// /api/assignments — giao bài, danh sách, xoá mềm, học sinh bắt đầu làm.
import { Hono } from 'hono';
import { workspaceLines, type AssignmentKind, type AssignmentStatus, type PrintableAssignment } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, conflict, forbidden, notFound, readJson, str } from '../lib/http';
import { multiInsert, nowIso, num, strOrNull, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { assertCanViewStudent, requireAuth, requireRole, studentScope } from '../middleware/auth';
import { listAssignments } from '../services/assignments';
import { buildStart, ATTEMPT_SELECT, loadExamItems, parseSnapshot, toStudentQuestion } from '../services/attempts';

export const assignmentRoutes = new Hono<AppEnv>();
assignmentRoutes.use('*', requireAuth);

const STATUSES: AssignmentStatus[] = ['pending', 'in_progress', 'submitted', 'late', 'overdue'];

function parseDue(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  if (Number.isNaN(t)) throw badRequest('Hạn nộp không hợp lệ.');
  return new Date(t).toISOString();
}

assignmentRoutes.post('/', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const examId = str(body.examId);
  if (!examId) throw badRequest('Chọn đề để giao.');
  if (body.kind !== 'homework' && body.kind !== 'classwork') throw badRequest('Loại bài phải là homework hoặc classwork.');
  const kind = body.kind as AssignmentKind;
  if (body.oralReview !== undefined && typeof body.oralReview !== 'boolean') throw badRequest('Tuỳ chọn hỏi lại không hợp lệ.');
  if (body.allowPause !== undefined && typeof body.allowPause !== 'boolean') throw badRequest('Tuỳ chọn tạm dừng không hợp lệ.');
  if (!Array.isArray(body.studentIds) || body.studentIds.length === 0 || body.studentIds.some((x) => typeof x !== 'string')) {
    throw badRequest('Chọn ít nhất 1 học sinh.');
  }
  const studentIds = [...new Set(body.studentIds as string[])];
  if (studentIds.length > 50) throw badRequest('Mỗi lần giao tối đa 50 học sinh.');
  const dueAt = parseDue(body.dueAt);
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
      ['id', 'exam_id', 'student_id', 'kind', 'assigned_at', 'due_at', 'note', 'oral_review', 'allow_pause'],
      studentIds.map((sid, i) => [ids[i], examId, sid, kind, now, dueAt, note, body.oralReview ? 1 : 0, body.allowPause === false ? 0 : 1]),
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
  const examId = c.req.query('examId');
  const assignments = await listAssignments(c.env.DB, {
    where: examId ? `${scope.where} AND a.exam_id = ?` : scope.where,
    params: examId ? [...scope.params, examId] : scope.params,
    limit: 1000, // đủ vài năm dạy; ít hơn thì bài cũ biến mất và số đếm ở bộ lọc bị sai
    status: status as AssignmentStatus | undefined,
    kind: kind as AssignmentKind | undefined,
  });
  return c.json({ assignments });
});

// Đổi hạn nộp / cho phép tạm dừng của bài đã giao, khỏi phải xoá và giao lại. Bài đã nộp thì không đổi được.
assignmentRoutes.patch('/:id', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const body = await readJson(c);
  const sets: string[] = [];
  const params: unknown[] = [];
  if ('dueAt' in body) (sets.push('due_at = ?'), params.push(parseDue(body.dueAt)));
  if ('allowPause' in body) {
    if (typeof body.allowPause !== 'boolean') throw badRequest('Tuỳ chọn tạm dừng không hợp lệ.');
    sets.push('allow_pause = ?');
    params.push(body.allowPause ? 1 : 0);
  }
  if (!sets.length) throw badRequest('Không có gì để cập nhật.');
  const res = await db
    .prepare(
      `UPDATE assignments SET ${sets.join(', ')} WHERE id = ? AND deleted = 0
         AND NOT EXISTS (SELECT 1 FROM attempts t WHERE t.assignment_id = assignments.id AND t.submitted_at IS NOT NULL)`,
    )
    .bind(...params, id)
    .run();
  const [assignment] = await listAssignments(db, { ids: [id] });
  if (!assignment) throw notFound('Không tìm thấy bài giao.');
  if (res.meta.changes === 0) throw conflict('Học sinh đã nộp bài này, không đổi được nữa.');
  return c.json({ assignment });
});

// Bản in cho phụ huynh và gia sư. Học sinh không in được: in ra là xem đề mà đồng hồ chưa chạy.
assignmentRoutes.get('/:id/print', requireRole('tutor', 'parent'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const row = await db
    .prepare(
      `SELECT a.exam_id, a.student_id, a.kind, a.due_at, e.title, e.description, e.duration_min, u.display_name, t.snapshot, t.submitted_at
       FROM assignments a JOIN exams e ON e.id = a.exam_id JOIN users u ON u.id = a.student_id
       LEFT JOIN attempts t ON t.assignment_id = a.id WHERE a.id = ? AND a.deleted = 0`,
    )
    .bind(id)
    .first<Row>();
  if (!row) throw notFound('Không tìm thấy bài được giao.');
  await assertCanViewStudent(c, row.student_id as string);
  // Đã bắt đầu làm: in đúng bản đề đã đóng băng của học sinh.
  const items = row.snapshot ? parseSnapshot(row) : await loadExamItems(db, row.exam_id as string);
  const hasAnswers = c.get('user').role === 'tutor' || !!row.submitted_at;
  const out: PrintableAssignment = {
    assignmentId: id,
    studentId: row.student_id as string,
    examTitle: row.title as string,
    description: row.description as string,
    durationMin: row.duration_min === null ? null : num(row.duration_min),
    studentName: row.display_name as string,
    kind: row.kind as AssignmentKind,
    dueAt: strOrNull(row.due_at),
    hasAnswers,
    // Phụ huynh chưa được xem lời giải nên máy chủ tính sẵn độ dài ô làm bài
    questions: items.map((s) => ({ ...toStudentQuestion(s), workLines: workspaceLines(s), ...(hasAnswers ? { answer: s.answer, solution: s.solution } : {}) })),
  };
  return c.json(out);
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
  const snapshot = await loadExamItems(db, asg.exam_id as string);
  if (snapshot.length === 0) throw badRequest('Đề này chưa có câu hỏi.');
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
