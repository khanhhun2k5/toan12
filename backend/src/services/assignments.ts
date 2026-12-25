// Truy vấn danh sách bài giao (kèm trạng thái tính khi đọc). Một truy vấn JOIN, không N+1.
import type { Assignment, AssignmentKind, AssignmentStatus } from '@toan12/shared';
import { num, rows, strOrNull, type Row } from '../lib/db';
import { computeStatus } from './assignmentStatus';

export interface ListOptions {
  /** Điều kiện SQL bổ sung trên alias `a` (đã tham số hoá) */
  where?: string;
  params?: unknown[];
  kind?: AssignmentKind;
  status?: AssignmentStatus;
  ids?: string[];
  submittedOnly?: boolean;
  orderBySubmitted?: boolean;
  limit?: number;
}

export function rowToAssignment(r: Row, now: Date): Assignment {
  const attemptId = strOrNull(r.attempt_id);
  const submittedAt = strOrNull(r.submitted_at);
  const dueAt = strOrNull(r.due_at);
  return {
    id: r.id as string,
    examId: r.exam_id as string,
    examTitle: r.exam_title as string,
    studentId: r.student_id as string,
    studentName: r.student_name as string,
    kind: r.kind as AssignmentKind,
    assignedAt: r.assigned_at as string,
    dueAt,
    oralReview: r.oral_review === 1,
    allowPause: num(r.allow_pause) === 1,
    paused: !!r.paused_at && !submittedAt,
    note: strOrNull(r.note),
    status: computeStatus({ dueAt, attemptId, submittedAt }, now),
    attemptId,
    score10: submittedAt && r.score10 !== null && r.score10 !== undefined ? num(r.score10) : null,
    submittedAt,
    integrityCount: num(r.integrity_count),
  };
}

export async function listAssignments(db: D1Database, o: ListOptions = {}, now = new Date()): Promise<Assignment[]> {
  const where = ['a.deleted = 0'];
  const params: unknown[] = [];
  if (o.where) {
    where.push(o.where);
    params.push(...(o.params ?? []));
  }
  if (o.kind) {
    where.push('a.kind = ?');
    params.push(o.kind);
  }
  if (o.ids) {
    where.push('a.id IN (SELECT value FROM json_each(?))');
    params.push(JSON.stringify(o.ids));
  }
  if (o.submittedOnly) where.push('t.submitted_at IS NOT NULL');
  const limit = o.limit ?? 200;
  // Trạng thái tính ở JS nên khi lọc theo status phải lấy rộng hơn rồi cắt.
  const fetchLimit = o.status ? 1000 : limit;
  const order = o.orderBySubmitted ? 't.submitted_at DESC' : 'a.assigned_at DESC, a.id DESC';
  const sql = `SELECT a.id, a.exam_id, a.student_id, a.kind, a.assigned_at, a.due_at, a.note, a.oral_review, a.allow_pause,
      e.title AS exam_title, u.display_name AS student_name,
      t.id AS attempt_id, t.submitted_at AS submitted_at, t.score10 AS score10, t.paused_at AS paused_at,
      (SELECT COUNT(*) FROM attempt_events ev WHERE ev.attempt_id = t.id) AS integrity_count
    FROM assignments a
    JOIN exams e ON e.id = a.exam_id
    JOIN users u ON u.id = a.student_id
    LEFT JOIN attempts t ON t.assignment_id = a.id
    WHERE ${where.join(' AND ')}
    ORDER BY ${order} LIMIT ?`;
  const list = (await rows(db.prepare(sql).bind(...params, fetchLimit))).map((r) => rowToAssignment(r, now));
  return (o.status ? list.filter((a) => a.status === o.status) : list).slice(0, limit);
}
