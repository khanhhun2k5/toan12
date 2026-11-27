import { Hono } from 'hono';
import { ORAL_OUTCOMES, type OralReview } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson } from '../lib/http';
import { requireAuth, requireRole } from '../middleware/auth';
import { toStudentQuestion, type SnapItem } from '../services/attempts';

export const oralReviews = new Hono<AppEnv>();
oralReviews.use('*', requireAuth, requireRole('tutor'));

oralReviews.get('/student/:studentId', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT t.id AS attemptId, e.title AS examTitle, t.review_index + 1 AS questionNumber,
       json_extract(t.snapshot, '$[' || t.review_index || ']') AS question, t.review_outcome AS outcome
     FROM attempts t JOIN assignments a ON a.id = t.assignment_id JOIN exams e ON e.id = t.exam_id
     WHERE t.student_id = ? AND a.deleted = 0 AND t.review_index IS NOT NULL
     ORDER BY t.review_outcome IS NULL DESC, t.submitted_at DESC, t.id`
  ).bind(c.req.param('studentId')).all<Omit<OralReview, 'question'> & { question: string }>();
  return c.json({ reviews: results.map((r) => ({ ...r, question: toStudentQuestion(JSON.parse(r.question) as SnapItem) })) });
});

oralReviews.put('/:attemptId', async (c) => {
  const { outcome } = await readJson(c);
  if (typeof outcome !== 'string' || !Object.prototype.hasOwnProperty.call(ORAL_OUTCOMES, outcome)) {
    throw badRequest('Chọn một kết quả hỏi lại.');
  }
  const result = await c.env.DB.prepare(
    `UPDATE attempts SET review_outcome = ? WHERE id = ? AND review_index IS NOT NULL
     AND assignment_id IN (SELECT id FROM assignments WHERE deleted = 0)`
  ).bind(outcome, c.req.param('attemptId')).run();
  if (!result.meta.changes) throw notFound('Không tìm thấy câu hỏi lại.');
  return c.json({ ok: true });
});
