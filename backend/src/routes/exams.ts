// /api/exams — đề thi (chỉ gia sư). Sửa/xoá đề không ảnh hưởng bài đã làm nhờ snapshot.
import { Hono } from 'hono';
import { matchesSearch, validateExam, type Exam, type ExamInput, type ExamSummary } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson, validation } from '../lib/http';
import { multiInsert, nowIso, num, rows, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { requireAuth, requireRole } from '../middleware/auth';
import { rowToQuestion } from '../services/questions';

export const examRoutes = new Hono<AppEnv>();
examRoutes.use('*', requireAuth, requireRole('tutor'));

const round2 = (n: number) => Math.round(n * 100) / 100;

function rowToSummary(r: Row): ExamSummary {
  return {
    id: r.id as string,
    title: r.title as string,
    description: r.description as string,
    durationMin: r.duration_min === null || r.duration_min === undefined ? null : num(r.duration_min),
    questionCount: num(r.question_count),
    maxScore: round2(num(r.max_score)),
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

function parseInput(raw: unknown): ExamInput {
  const v = validateExam(raw);
  if (!v.ok) throw validation(v.errors);
  return v.value;
}

/** Mọi questionId phải tồn tại và chưa xoá. */
async function assertQuestionsExist(db: D1Database, input: ExamInput): Promise<void> {
  const res = await db
    .prepare('SELECT COUNT(*) AS n FROM questions WHERE deleted = 0 AND id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(input.questions.map((q) => q.questionId)))
    .first<Row>();
  if (num(res?.n) !== input.questions.length) throw badRequest('Có câu hỏi không tồn tại hoặc đã bị xoá.');
}

const questionRows = (db: D1Database, examId: string, input: ExamInput) =>
  multiInsert(
    db,
    'exam_questions',
    ['exam_id', 'position', 'question_id', 'points'],
    input.questions.map((q, i) => [examId, i + 1, q.questionId, q.points]),
  );

async function loadExam(db: D1Database, id: string): Promise<Exam | null> {
  const [examRes, qRes] = await db.batch<Row>([
    db.prepare('SELECT * FROM exams WHERE id = ? AND deleted = 0').bind(id),
    db
      .prepare(
        `SELECT eq.points AS eq_points, q.* FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
         WHERE eq.exam_id = ? ORDER BY eq.position`,
      )
      .bind(id),
  ]);
  const e = examRes!.results[0];
  if (!e) return null;
  const questions = qRes!.results.map((r) => ({
    questionId: r.id as string,
    points: num(r.eq_points),
    question: rowToQuestion(r),
  }));
  return {
    id: e.id as string,
    title: e.title as string,
    description: e.description as string,
    durationMin: e.duration_min === null || e.duration_min === undefined ? null : num(e.duration_min),
    questionCount: questions.length,
    maxScore: round2(questions.reduce((s, q) => s + q.points, 0)),
    createdAt: e.created_at as string,
    updatedAt: e.updated_at as string,
    questions,
  };
}

examRoutes.get('/', async (c) => {
  const q = c.req.query('q') ?? '';
  const list = await rows(
    c.env.DB.prepare(
      `SELECT e.id, e.title, e.description, e.duration_min, e.created_at, e.updated_at,
         COUNT(eq.question_id) AS question_count, COALESCE(SUM(eq.points), 0) AS max_score
       FROM exams e LEFT JOIN exam_questions eq ON eq.exam_id = e.id
       WHERE e.deleted = 0 GROUP BY e.id ORDER BY e.updated_at DESC, e.id LIMIT 500`,
    ),
  );
  // Lọc không dấu ở JS (tiêu đề lưu có dấu, SQLite LIKE không gấp dấu tiếng Việt).
  const exams = list.map(rowToSummary).filter((e) => !q || matchesSearch(`${e.title} ${e.description}`, q));
  return c.json({ exams });
});

examRoutes.get('/:id', async (c) => {
  const exam = await loadExam(c.env.DB, c.req.param('id'));
  if (!exam) throw notFound('Không tìm thấy đề.');
  return c.json({ exam });
});

examRoutes.post('/', async (c) => {
  const db = c.env.DB;
  const input = parseInput(await readJson(c));
  await assertQuestionsExist(db, input);
  const id = newId();
  const now = nowIso();
  await db.batch([
    db
      .prepare('INSERT INTO exams (id, title, description, duration_min, deleted, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?)')
      .bind(id, input.title, input.description, input.durationMin, now, now),
    ...questionRows(db, id, input),
  ]);
  return c.json({ exam: await loadExam(db, id) });
});

examRoutes.put('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const input = parseInput(await readJson(c));
  if (!(await db.prepare('SELECT 1 AS ok FROM exams WHERE id = ? AND deleted = 0').bind(id).first())) throw notFound('Không tìm thấy đề.');
  await assertQuestionsExist(db, input);
  await db.batch([
    db
      .prepare('UPDATE exams SET title = ?, description = ?, duration_min = ?, updated_at = ? WHERE id = ?')
      .bind(input.title, input.description, input.durationMin, nowIso(), id),
    db.prepare('DELETE FROM exam_questions WHERE exam_id = ?').bind(id),
    ...questionRows(db, id, input),
  ]);
  return c.json({ exam: await loadExam(db, id) });
});

examRoutes.delete('/:id', async (c) => {
  const res = await c.env.DB.prepare('UPDATE exams SET deleted = 1, updated_at = ? WHERE id = ? AND deleted = 0')
    .bind(nowIso(), c.req.param('id'))
    .run();
  if (res.meta.changes === 0) throw notFound('Không tìm thấy đề.');
  return c.json({ ok: true });
});

