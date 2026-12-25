// /api/questions — ngân hàng câu hỏi (chỉ gia sư), tìm toàn văn FTS5 không dấu.
import { Hono } from 'hono';
import { toFtsQuery, validateQuestion, type Paged, type Question, type QuestionInput, type QuestionUsage, type TopicInfo } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, parsePaging, readJson, validation } from '../lib/http';
import { multiInsert, nowIso, num, rows, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { requireAuth, requireRole } from '../middleware/auth';
import { buildPlain, INSERT_COLS, insertValues, rowToQuestion } from '../services/questions';

export const questionRoutes = new Hono<AppEnv>();
questionRoutes.use('*', requireAuth, requireRole('tutor'));

function parseInput(raw: unknown, prefix = ''): QuestionInput {
  const v = validateQuestion(raw);
  if (!v.ok) throw validation(v.errors.map((e) => prefix + e));
  return v.value;
}

questionRoutes.get('/', async (c) => {
  const db = c.env.DB;
  const { page, pageSize, offset } = parsePaging(c);
  const type = c.req.query('type');
  const level = c.req.query('level');
  const topic = c.req.query('topic');
  // '~' = câu chưa phân dạng (chuỗi rỗng không đi qua query string được)
  const subRaw = c.req.query('subtopic');
  const subtopic = subRaw === '~' ? '' : subRaw;
  const usage = c.req.query('usage');
  const notDoneBy = c.req.query('notDoneBy');
  const q = c.req.query('q');
  const examId = c.req.query('examId');
  if (usage && usage !== 'used' && usage !== 'unused') throw badRequest('Bộ lọc đã dùng/chưa dùng không hợp lệ.');
  if (type && type !== 'mcq' && type !== 'tf' && type !== 'short') throw badRequest('Dạng câu không hợp lệ.');
  if (level && !['1', '2', '3', '4'].includes(level)) throw badRequest('Mức độ phải từ 1 đến 4.');

  const where = ['q.deleted = 0'];
  const params: unknown[] = [];
  if (type) (where.push('q.type = ?'), params.push(type));
  if (level) (where.push('q.level = ?'), params.push(Number(level)));
  if (topic) (where.push('q.topic = ?'), params.push(topic));
  // subtopic rỗng ('') hợp lệ: lọc câu chưa phân dạng trong chủ đề
  if (subtopic !== undefined) (where.push('q.subtopic = ?'), params.push(subtopic));
  const inLiveExam = 'SELECT 1 FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id WHERE eq.question_id = q.id AND e.deleted = 0';
  if (usage === 'used') where.push(`EXISTS (${inLiveExam})`);
  if (usage === 'unused') where.push(`NOT EXISTS (${inLiveExam})`);
  // Câu học sinh này chưa từng được giao (trong bất kỳ đề nào đã giao, kể cả đã làm)
  if (notDoneBy) {
    where.push(
      `NOT EXISTS (SELECT 1 FROM exam_questions eq JOIN assignments a ON a.exam_id = eq.exam_id
         WHERE eq.question_id = q.id AND a.student_id = ? AND a.deleted = 0)`,
    );
    params.push(notDoneBy);
  }

  // Các câu của một đề, theo đúng số thứ tự trong đề
  if (examId) (where.push('src.exam_id = ?'), params.push(examId));

  const fts = q ? toFtsQuery(q) : null;
  const from = (fts ? 'questions_fts JOIN questions q ON q.seq = questions_fts.rowid' : 'questions q') + (examId ? ' JOIN exam_questions src ON src.question_id = q.id' : '');
  if (fts) where.unshift('questions_fts MATCH ?');
  const bind = fts ? [fts, ...params] : params;
  const order = examId ? 'src.position' : fts ? 'bm25(questions_fts), q.id' : 'q.updated_at DESC, q.id';

  const [countRes, listRes] = await db.batch<Row>([
    db.prepare(`SELECT COUNT(*) AS n FROM ${from} WHERE ${where.join(' AND ')}`).bind(...bind),
    db.prepare(`SELECT q.*${examId ? ', src.position AS exam_position' : ''} FROM ${from} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...bind, pageSize, offset),
  ]);
  const items: Question[] = listRes!.results.map((r) => (examId ? { ...rowToQuestion(r), position: num(r.exam_position) } : rowToQuestion(r)));
  // Các đề đang dùng từng câu (1 truy vấn cho cả trang)
  if (items.length) {
    const used = await rows(
      db
        .prepare(
          `SELECT eq.question_id, e.id AS exam_id, e.title FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id
           WHERE e.deleted = 0 AND eq.question_id IN (SELECT value FROM json_each(?)) ORDER BY e.updated_at DESC`,
        )
        .bind(JSON.stringify(items.map((x) => x.id))),
    );
    const byQ = new Map<string, QuestionUsage[]>();
    for (const r of used) {
      const list = byQ.get(r.question_id as string) ?? [];
      list.push({ examId: r.exam_id as string, title: r.title as string });
      byQ.set(r.question_id as string, list);
    }
    for (const it of items) it.usedIn = byQ.get(it.id) ?? [];
  }
  const body: Paged<Question> = {
    items,
    total: num(countRes!.results[0]?.n),
    page,
    pageSize,
  };
  return c.json(body);
});

questionRoutes.get('/topics', async (c) => {
  const list = await rows(
    c.env.DB.prepare(
      "SELECT topic, subtopic, COUNT(*) AS count FROM questions WHERE deleted = 0 AND topic <> '' GROUP BY topic, subtopic",
    ),
  );
  const map = new Map<string, TopicInfo>();
  for (const r of list) {
    const t = r.topic as string;
    const info = map.get(t) ?? { topic: t, count: 0, subtopics: [] };
    info.count += num(r.count);
    if (r.subtopic) info.subtopics.push({ subtopic: r.subtopic as string, count: num(r.count) });
    map.set(t, info);
  }
  const topics = [...map.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic, 'vi'));
  for (const t of topics) t.subtopics.sort((a, b) => a.subtopic.localeCompare(b.subtopic, 'vi', { numeric: true }));
  return c.json({ topics });
});

questionRoutes.post('/bulk', async (c) => {
  const body = await readJson(c);
  if (!Array.isArray(body.questions) || body.questions.length === 0) throw badRequest('Cần ít nhất 1 câu hỏi.');
  if (body.questions.length > 100) throw badRequest('Mỗi lần nhập tối đa 100 câu.');
  const inputs = body.questions.map((x, i) => parseInput(x, `Câu ${i + 1}: `));
  const now = nowIso();
  const ids = inputs.map(() => newId());
  const rowsToInsert = inputs.map((q, i) => insertValues(ids[i]!, q, now));
  // ≤ 15 câu lệnh (7 dòng/câu lệnh do giới hạn 100 tham số) trong 1 batch = 1 transaction.
  await c.env.DB.batch(multiInsert(c.env.DB, 'questions', INSERT_COLS, rowsToInsert));
  const created: Question[] = inputs.map((q, i) => ({ ...q, subtopic: q.subtopic ?? '', id: ids[i]!, createdAt: now, updatedAt: now }));
  return c.json({ created });
});

questionRoutes.get('/:id', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM questions WHERE id = ? AND deleted = 0').bind(c.req.param('id')).first<Row>();
  if (!r) throw notFound('Không tìm thấy câu hỏi.');
  return c.json({ question: rowToQuestion(r) });
});

questionRoutes.post('/', async (c) => {
  const input = parseInput(await readJson(c));
  const id = newId();
  const now = nowIso();
  await c.env.DB.batch(multiInsert(c.env.DB, 'questions', INSERT_COLS, [insertValues(id, input, now)]));
  return c.json({ question: { ...input, subtopic: input.subtopic ?? '', id, createdAt: now, updatedAt: now } satisfies Question });
});

questionRoutes.put('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const input = parseInput(await readJson(c));
  const now = nowIso();
  const [upd, sel] = await db.batch<Row>([
    db
      .prepare(
        `UPDATE questions SET type = ?, content = ?, options = ?, answer = ?, solution = ?, figures = ?,
           topic = ?, subtopic = ?, level = ?, tags = ?, plain = ?, updated_at = ? WHERE id = ? AND deleted = 0`,
      )
      .bind(
        input.type,
        input.content,
        JSON.stringify(input.options),
        JSON.stringify(input.answer),
        input.solution,
        JSON.stringify(input.figures),
        input.topic,
        input.subtopic ?? '',
        input.level,
        input.tags.join(','),
        buildPlain(input),
        now,
        id,
      ),
    db.prepare('SELECT * FROM questions WHERE id = ?').bind(id),
  ]);
  if (upd!.meta.changes === 0) throw notFound('Không tìm thấy câu hỏi.');
  return c.json({ question: rowToQuestion(sel!.results[0]!) });
});

questionRoutes.delete('/:id', async (c) => {
  const res = await c.env.DB.prepare('UPDATE questions SET deleted = 1, updated_at = ? WHERE id = ? AND deleted = 0')
    .bind(nowIso(), c.req.param('id'))
    .run();
  if (res.meta.changes === 0) throw notFound('Không tìm thấy câu hỏi.');
  return c.json({ ok: true });
});
