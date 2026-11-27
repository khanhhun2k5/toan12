// /api/questions — ngân hàng câu hỏi (chỉ gia sư), tìm toàn văn FTS5 không dấu.
import { Hono } from 'hono';
import { toFtsQuery, validateQuestion, type Paged, type Question, type QuestionInput } from '@toan12/shared';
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
  const q = c.req.query('q');
  if (type && type !== 'mcq' && type !== 'tf' && type !== 'short') throw badRequest('Dạng câu không hợp lệ.');
  if (level && !['1', '2', '3', '4'].includes(level)) throw badRequest('Mức độ phải từ 1 đến 4.');

  const where = ['q.deleted = 0'];
  const params: unknown[] = [];
  if (type) (where.push('q.type = ?'), params.push(type));
  if (level) (where.push('q.level = ?'), params.push(Number(level)));
  if (topic) (where.push('q.topic = ?'), params.push(topic));

  const fts = q ? toFtsQuery(q) : null;
  const from = fts ? 'questions_fts JOIN questions q ON q.seq = questions_fts.rowid' : 'questions q';
  if (fts) where.unshift('questions_fts MATCH ?');
  const bind = fts ? [fts, ...params] : params;
  const order = fts ? 'bm25(questions_fts), q.id' : 'q.updated_at DESC, q.id';

  const [countRes, listRes] = await db.batch<Row>([
    db.prepare(`SELECT COUNT(*) AS n FROM ${from} WHERE ${where.join(' AND ')}`).bind(...bind),
    db.prepare(`SELECT q.* FROM ${from} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...bind, pageSize, offset),
  ]);
  const body: Paged<Question> = {
    items: listRes!.results.map(rowToQuestion),
    total: num(countRes!.results[0]?.n),
    page,
    pageSize,
  };
  return c.json(body);
});

questionRoutes.get('/topics', async (c) => {
  const list = await rows(
    c.env.DB.prepare(
      "SELECT topic, COUNT(*) AS count FROM questions WHERE deleted = 0 AND topic <> '' GROUP BY topic ORDER BY count DESC, topic",
    ),
  );
  return c.json({ topics: list.map((r) => ({ topic: r.topic as string, count: num(r.count) })) });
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
  const created: Question[] = inputs.map((q, i) => ({ ...q, id: ids[i]!, createdAt: now, updatedAt: now }));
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
  return c.json({ question: { ...input, id, createdAt: now, updatedAt: now } satisfies Question });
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
           topic = ?, level = ?, tags = ?, plain = ?, updated_at = ? WHERE id = ? AND deleted = 0`,
      )
      .bind(
        input.type,
        input.content,
        JSON.stringify(input.options),
        JSON.stringify(input.answer),
        input.solution,
        JSON.stringify(input.figures),
        input.topic,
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
