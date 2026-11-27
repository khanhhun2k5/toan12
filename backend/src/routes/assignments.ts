// /api/assignments — giao bài, danh sách, xoá mềm, học sinh bắt đầu làm.
import { Hono } from 'hono';
import type { AssignmentKind, AssignmentStatus } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, conflict, forbidden, notFound, readJson, str } from '../lib/http';
import { multiInsert, nowIso, num, parseJson, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { requireAuth, requireRole, studentScope } from '../middleware/auth';
import { listAssignments } from '../services/assignments';
import { buildStart, ATTEMPT_SELECT, type SnapItem } from '../services/attempts';

export const assignmentRoutes = new Hono<AppEnv>();
assignmentRoutes.use('*', requireAuth);

const STATUSES: AssignmentStatus[] = ['pending', 'in_progress', 'submitted', 'late', 'overdue'];

assignmentRoutes.post('/', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const examId = str(body.examId);
  if (!examId) throw badRequest('Chọn đề để giao.');
  if (body.kind !== 'homework' && body.kind !== 'classwork') throw badRequest('Loại bài phải là homework hoặc classwork.');
  const kind = body.kind as AssignmentKind;
  if (body.oralReview !== undefined && typeof body.oralReview !== 'boolean') throw badRequest('Tuỳ chọn hỏi lại không hợp lệ.');
  if (!Array.isArray(body.studentIds) || body.studentIds.length === 0 || body.studentIds.some((x) => typeof x !== 'string')) {
    throw badRequest('Chọn ít nhất 1 học sinh.');
  }
  const studentIds = [...new Set(body.studentIds as string[])];
  if (studentIds.length > 50) throw badRequest('Mỗi lần giao tối đa 50 học sinh.');
  let dueAt: string | null = null;
  if (body.dueAt !== null && body.dueAt !== undefined && body.dueAt !== '') {
    const t = typeof body.dueAt === 'string' ? Date.parse(body.dueAt) : NaN;
    if (Number.isNaN(t)) throw badRequest('Hạn nộp không hợp lệ.');
    dueAt = new Date(t).toISOString();
  }
  const note = body.note === undefined || body.note === null ? null : str(body.note).slice(0, 1000) || null;

  const [examRes, studentRes] = await db.batch<Row>([
    db.prepare('SELECT 1 AS ok FROM exams WHERE id = ? AND deleted = 0').bind(examId),
    db
      .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND active = 1 AND id IN (SELECT value FROM json_each(?))")
      .bind(JSON.stringify(studentIds)),
  ]);
  if (!examRes!.results[0]) throw notFound('Không tìm thấy đề.');
  if (num(studentRes!.results[0]?.n) !== studentIds.length) throw badRequest('Có học sinh không tồn tại hoặc đã bị vô hiệu hoá.');

  const now = nowIso();
  const ids = studentIds.map(() => newId());
  await db.batch(
    multiInsert(
      db,
      'assignments',
      ['id', 'exam_id', 'student_id', 'kind', 'assigned_at', 'due_at', 'note', 'oral_review'],
      studentIds.map((sid, i) => [ids[i], examId, sid, kind, now, dueAt, note, body.oralReview ? 1 : 0]),
    ),
  );
  return c.json({ assignments: await listAssignments(db, { ids }) });
});

assignmentRoutes.get('/', async (c) => {
  const status = c.req.query('status');
  const kind = c.req.query('kind');
  if (status && !STATUSES.includes(status as AssignmentStatus)) throw badRequest('Trạng thái không hợp lệ.');
  if (kind && kind !== 'homework' && kind !== 'classwork') throw badRequest('Loại bài không hợp lệ.');
  const scope = await studentScope(c, c.req.query('studentId') || undefined, 'a.student_id');
  const assignments = await listAssignments(c.env.DB, {
    where: scope.where,
    params: scope.params,
    status: status as AssignmentStatus | undefined,
    kind: kind as AssignmentKind | undefined,
  });
  return c.json({ assignments });
});

assignmentRoutes.delete('/:id', requireRole('tutor'), async (c) => {
  const res = await c.env.DB.prepare('UPDATE assignments SET deleted = 1 WHERE id = ? AND deleted = 0').bind(c.req.param('id')).run();
  if (res.meta.changes === 0) throw notFound('Không tìm thấy bài giao.');
  return c.json({ ok: true });
});

assignmentRoutes.post('/:id/start', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const me = c.get('user');
  const [asgRes, attRes] = await db.batch<Row>([
    db.prepare('SELECT id, exam_id, student_id FROM assignments WHERE id = ? AND deleted = 0').bind(id),
    db.prepare(`${ATTEMPT_SELECT} WHERE t.assignment_id = ?`).bind(id),
  ]);
  const asg = asgRes!.results[0];
  if (!asg) throw notFound('Không tìm thấy bài được giao.');
  if (asg.student_id !== me.id) throw forbidden('Bài này không được giao cho bạn.');

  const existing = attRes!.results[0];
  if (existing) {
    if (existing.submitted_at) throw conflict('Bạn đã nộp bài này rồi.', { attemptId: existing.id });
    return c.json(buildStart(existing));
  }

  // Lần đầu: đóng băng nội dung + đáp án + điểm của đề vào snapshot.
  const qRes = await db
    .prepare(
      `SELECT eq.points AS eq_points, q.id, q.type, q.content, q.options, q.figures, q.answer, q.solution, q.topic
       FROM exam_questions eq JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = ? ORDER BY eq.position`,
    )
    .bind(asg.exam_id)
    .all<Row>();
  if (qRes.results.length === 0) throw badRequest('Đề này chưa có câu hỏi.');
  const snapshot: SnapItem[] = qRes.results.map((r) => ({
    questionId: r.id as string,
    points: num(r.eq_points),
    type: r.type as SnapItem['type'],
    content: r.content as string,
    options: parseJson<string[]>(r.options, []),
    figures: parseJson<SnapItem['figures']>(r.figures, {}),
    answer: parseJson<SnapItem['answer']>(r.answer, { type: 'short', value: '' }),
    solution: r.solution as string,
    topic: r.topic as string,
  }));
  // INSERT OR IGNORE (assignment_id UNIQUE): hai lần bấm "bắt đầu" đồng thời cùng nhận một attempt.
  const [, created] = await db.batch<Row>([
    db
      .prepare('INSERT OR IGNORE INTO attempts (id, assignment_id, student_id, exam_id, snapshot, answers, started_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(newId(), id, me.id, asg.exam_id, JSON.stringify(snapshot), '{}', nowIso()),
    db.prepare(`${ATTEMPT_SELECT} WHERE t.assignment_id = ?`).bind(id),
  ]);
  const row = created!.results[0]!;
  if (row.submitted_at) throw conflict('Bạn đã nộp bài này rồi.', { attemptId: row.id });
  return c.json(buildStart(row));
});
