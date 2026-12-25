// Phiếu của buổi học: mỗi phiếu là một đề, kèm lần giao gần nhất của đề đó cho chính học sinh của buổi (hạn nộp, trạng thái, điểm).
import type { SessionSheet } from '@toan12/shared';
import { rows } from '../lib/db';
import { listAssignments } from './assignments';

/** Phiếu theo từng buổi, đúng thứ tự thêm vào. Hai truy vấn cho cả danh sách buổi. */
export async function loadSheets(db: D1Database, sessions: { id: string; studentId: string }[]): Promise<Map<string, SessionSheet[]>> {
  const out = new Map<string, SessionSheet[]>();
  if (!sessions.length) return out;
  const list = await rows(
    db
      .prepare(
        `SELECT ss.session_id, ss.exam_id, e.title FROM session_sheets ss JOIN exams e ON e.id = ss.exam_id AND e.deleted = 0
         WHERE ss.session_id IN (SELECT value FROM json_each(?)) ORDER BY ss.added_at, ss.rowid`,
      )
      .bind(JSON.stringify(sessions.map((s) => s.id))),
  );
  if (!list.length) return out;
  const assigned = await listAssignments(db, {
    where: 'a.exam_id IN (SELECT value FROM json_each(?)) AND a.student_id IN (SELECT value FROM json_each(?))',
    params: [JSON.stringify([...new Set(list.map((r) => r.exam_id))]), JSON.stringify([...new Set(sessions.map((s) => s.studentId))])],
    limit: 1000,
  });
  const studentOf = new Map(sessions.map((s) => [s.id, s.studentId]));
  for (const r of list) {
    const sessionId = r.session_id as string;
    // Danh sách xếp mới trước nên phần tử đầu tiên khớp là lần giao gần nhất
    const a = assigned.find((x) => x.examId === r.exam_id && x.studentId === studentOf.get(sessionId));
    const sheets = out.get(sessionId) ?? [];
    sheets.push({
      examId: r.exam_id as string,
      title: r.title as string,
      assignment: a ? { id: a.id, dueAt: a.dueAt, status: a.status, score10: a.score10, attemptId: a.attemptId } : null,
    });
    out.set(sessionId, sheets);
  }
  return out;
}
