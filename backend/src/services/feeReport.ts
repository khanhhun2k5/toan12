// Báo cáo học phí tháng của một học sinh: buổi học, phiếu, kết quả bài làm, tiền từng buổi và tổng.
import type { FeeReport } from '@toan12/shared';
import { num, rows, strOrNull, type Row } from '../lib/db';
import { listAssignments } from './assignments';
import { buildSalaryMonth, getPaymentInfo, getPaymentQr, monthRange } from './salary';
import { loadSheets } from './sessionSheets';

export async function buildFeeReport(db: D1Database, studentId: string, month: string): Promise<FeeReport | null> {
  const [from, to] = monthRange(month);
  const student = await db.prepare("SELECT id, display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId).first<Row>();
  if (!student) return null;
  // Ranh giới tháng theo giờ Việt Nam, đổi sang UTC để so với assigned_at (ISO UTC)
  const [y, m] = month.split('-').map(Number) as [number, number];
  const monthStart = new Date(Date.UTC(y, m - 1, 1) - 7 * 3600_000).toISOString();
  const monthEnd = new Date(Date.UTC(y, m, 1) - 7 * 3600_000).toISOString();
  const [sessionRows, inMonth, salary, paymentInfo, paymentQr] = await Promise.all([
    rows(
      db
        .prepare(
          'SELECT * FROM sessions WHERE student_id = ? AND date BETWEEN ? AND ? ORDER BY date, start_time',
        )
        .bind(studentId, from, to),
    ),
    listAssignments(db, { where: 'a.student_id = ? AND a.assigned_at >= ? AND a.assigned_at < ?', params: [studentId, monthStart, monthEnd], limit: 500 }),
    buildSalaryMonth(db, month, studentId),
    getPaymentInfo(db),
    getPaymentQr(db),
  ]);

  const sheets = await loadSheets(db, sessionRows.map((r) => ({ id: r.id as string, studentId })));

  const scores = inMonth.map((a) => a.score10).filter((x): x is number => x !== null);
  const row = salary.rows[0];
  return {
    month,
    student: { id: student.id as string, name: student.display_name as string },
    feePerSession: salary.feePerSession,
    paymentInfo,
    paymentQr,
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
      sheets: sheets.get(r.id as string) ?? [],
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
