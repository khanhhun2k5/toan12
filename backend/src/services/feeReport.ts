// Báo cáo học phí tháng của một học sinh: buổi học, phiếu, kết quả bài làm, tiền từng buổi và tổng.
import { type Assignment, type FeeReport, type FeeReportSheet } from '@toan12/shared';
import { num, rows, strOrNull, type Row } from '../lib/db';
import { listAssignments } from './assignments';
import { buildSalaryMonth, getPaymentInfo, monthRange } from './salary';

export async function buildFeeReport(db: D1Database, studentId: string, month: string): Promise<FeeReport | null> {
  const [from, to] = monthRange(month);
  const student = await db.prepare("SELECT id, display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId).first<Row>();
  if (!student) return null;
  // Ranh giới tháng theo giờ Việt Nam, đổi sang UTC để so với assigned_at (ISO UTC)
  const [y, m] = month.split('-').map(Number) as [number, number];
  const monthStart = new Date(Date.UTC(y, m - 1, 1) - 7 * 3600_000).toISOString();
  const monthEnd = new Date(Date.UTC(y, m, 1) - 7 * 3600_000).toISOString();
  const [sessionRows, inMonth, salary, paymentInfo] = await Promise.all([
    rows(
      db
        .prepare(
          `SELECT s.*, ce.title AS class_exam_title, he.title AS homework_exam_title FROM sessions s
           LEFT JOIN exams ce ON ce.id = s.class_exam_id AND ce.deleted = 0
           LEFT JOIN exams he ON he.id = s.homework_exam_id AND he.deleted = 0
           WHERE s.student_id = ? AND s.date BETWEEN ? AND ? ORDER BY s.date, s.start_time`,
        )
        .bind(studentId, from, to),
    ),
    listAssignments(db, { where: 'a.student_id = ? AND a.assigned_at >= ? AND a.assigned_at < ?', params: [studentId, monthStart, monthEnd], limit: 500 }),
    buildSalaryMonth(db, month, studentId),
    getPaymentInfo(db),
  ]);

  // Bài giao gần nhất của học sinh cho mỗi phiếu (phiếu có thể được giao ở tháng khác)
  const sheetExamIds = [...new Set(sessionRows.flatMap((r) => [r.class_exam_id, r.homework_exam_id]).filter((x): x is string => typeof x === 'string'))];
  const sheetAssignments = sheetExamIds.length
    ? await listAssignments(db, { where: 'a.student_id = ? AND a.exam_id IN (SELECT value FROM json_each(?))', params: [studentId, JSON.stringify(sheetExamIds)], limit: 500 })
    : [];
  const byExam = new Map<string, Assignment>();
  for (const a of sheetAssignments) if (!byExam.has(a.examId)) byExam.set(a.examId, a);
  const sheetOf = (kind: FeeReportSheet['kind'], id: unknown, title: unknown): FeeReportSheet | null => {
    if (typeof id !== 'string' || typeof title !== 'string') return null;
    const a = byExam.get(id);
    return { kind, examId: id, title, status: a?.status ?? null, score10: a?.score10 ?? null };
  };

  const scores = inMonth.map((a) => a.score10).filter((x): x is number => x !== null);
  const row = salary.rows[0];
  return {
    month,
    student: { id: student.id as string, name: student.display_name as string },
    feePerSession: salary.feePerSession,
    paymentInfo,
    sessions: sessionRows.map((r) => ({
      id: r.id as string,
      date: r.date as string,
      startTime: strOrNull(r.start_time),
      durationMin: num(r.duration_min),
      topic: r.topic as string,
      content: r.content as string,
      tutorNote: r.tutor_note as string,
      status: r.status as 'done' | 'cancelled',
      fee: num(r.fee),
      sheets: [sheetOf('class', r.class_exam_id, r.class_exam_title), sheetOf('homework', r.homework_exam_id, r.homework_exam_title)].filter(
        (x): x is FeeReportSheet => x !== null,
      ),
    })),
    assignments: inMonth
      .slice()
      .reverse()
      .map((a) => ({ examId: a.examId, examTitle: a.examTitle, kind: a.kind, assignedAt: a.assignedAt, status: a.status, score10: a.score10 })),
    sessionsDone: row?.sessions ?? 0,
    totalAmount: row?.amount ?? 0,
    paid: row?.paid ?? false,
    paidAt: row?.paidAt ?? null,
    averageScore: scores.length ? Math.round((scores.reduce((s, x) => s + x, 0) / scores.length) * 100) / 100 : null,
  };
}
