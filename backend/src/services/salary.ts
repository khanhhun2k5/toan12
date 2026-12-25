// Lương / học phí theo tháng.
import { DEFAULT_FEE_PER_SESSION, DEFAULT_TEACHING_DAYS, lastMonths, parseTeachingDays, vnMonth, type SalaryHistory, type SalaryHistoryRow, type SalaryMonth, type SalaryRow, type TeachingDay } from '@toan12/shared';
import { num, rows, strOrNull, type Row } from '../lib/db';

const FEE_KEY = 'fee_per_session';

export async function getFee(db: D1Database): Promise<number> {
  const r = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(FEE_KEY).first<Row>();
  const n = r ? Number(r.value) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : DEFAULT_FEE_PER_SESSION;
}

export async function setFee(db: D1Database, fee: number): Promise<void> {
  await db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(FEE_KEY, String(fee))
    .run();
}

const PAYMENT_KEY = 'payment_info';
export const MAX_PAYMENT_INFO = 500;

/** Thông tin nhận tiền (ngân hàng, số tài khoản, chủ tài khoản) in trên báo cáo học phí. */
export async function getPaymentInfo(db: D1Database): Promise<string> {
  const r = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(PAYMENT_KEY).first<Row>();
  return typeof r?.value === 'string' ? r.value : '';
}

export async function setPaymentInfo(db: D1Database, value: string): Promise<void> {
  await db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(PAYMENT_KEY, value)
    .run();
}

const QR_KEY = 'payment_qr';
/** Trình duyệt đã thu nhỏ ảnh trước khi gửi; giới hạn này giữ một dòng D1 gọn */
export const MAX_QR_CHARS = 700_000;

/** Ảnh mã QR nhận tiền, lưu dạng data URL. Tách khỏi các cài đặt khác vì nặng hơn nhiều. */
export async function getPaymentQr(db: D1Database): Promise<string | null> {
  const r = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(QR_KEY).first<Row>();
  return typeof r?.value === 'string' ? r.value : null;
}

export async function setPaymentQr(db: D1Database, value: string | null): Promise<void> {
  if (value === null) await db.prepare('DELETE FROM settings WHERE key = ?').bind(QR_KEY).run();
  else await db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(QR_KEY, value).run();
}

const SCHEDULE_KEY = 'teaching_days';

/** Lịch dạy cố định hằng tuần; chưa lưu thì mặc định Thứ hai và Thứ năm. */
export async function getTeachingDays(db: D1Database): Promise<TeachingDay[]> {
  const r = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(SCHEDULE_KEY).first<Row>();
  if (typeof r?.value !== 'string') return DEFAULT_TEACHING_DAYS;
  try {
    return parseTeachingDays(JSON.parse(r.value)) ?? DEFAULT_TEACHING_DAYS;
  } catch {
    return DEFAULT_TEACHING_DAYS;
  }
}

export async function setTeachingDays(db: D1Database, days: TeachingDay[]): Promise<void> {
  await db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(SCHEDULE_KEY, JSON.stringify(days))
    .run();
}

/** Khoảng ngày của tháng (so sánh chuỗi YYYY-MM-DD). */
export const monthRange = (month: string): [string, string] => [`${month}-01`, `${month}-31`];

/** Bảng lương một tháng; `studentId` để chỉ lấy 1 học sinh. Buổi huỷ có fee 0 nên không làm tăng tiền. */
export async function buildSalaryMonth(db: D1Database, month: string, studentId?: string): Promise<SalaryMonth> {
  const [from, to] = monthRange(month);
  const sessionSql = `SELECT s.student_id, u.display_name AS student_name,
         SUM(CASE WHEN s.status = 'done' THEN 1 ELSE 0 END) AS sessions, COALESCE(SUM(s.fee), 0) AS amount
       FROM sessions s JOIN users u ON u.id = s.student_id
       WHERE s.date BETWEEN ? AND ?${studentId ? ' AND s.student_id = ?' : ''}
       GROUP BY s.student_id`;
  const sessionStmt = db.prepare(sessionSql).bind(...(studentId ? [from, to, studentId] : [from, to]));
  const [sessionRes, payRes, fee] = await Promise.all([
    rows(sessionStmt),
    rows(db.prepare('SELECT student_id, paid_at FROM payments WHERE month = ?').bind(month)),
    getFee(db),
  ]);
  const paidAt = new Map(payRes.map((r) => [r.student_id as string, r.paid_at as string]));
  const salaryRows: SalaryRow[] = sessionRes
    .map((r) => ({
      studentId: r.student_id as string,
      studentName: r.student_name as string,
      sessions: num(r.sessions),
      amount: num(r.amount),
      paid: paidAt.has(r.student_id as string),
      paidAt: paidAt.get(r.student_id as string) ?? null,
    }))
    .sort((a, b) => a.studentName.localeCompare(b.studentName, 'vi'));
  return {
    month,
    feePerSession: fee,
    rows: salaryRows,
    totalSessions: salaryRows.reduce((s, r) => s + r.sessions, 0),
    totalAmount: salaryRows.reduce((s, r) => s + r.amount, 0),
    paidAmount: salaryRows.filter((r) => r.paid).reduce((s, r) => s + r.amount, 0),
  };
}

/** Lịch sử n tháng gần nhất (tăng dần theo tháng, tháng không có buổi vẫn có dòng 0), chung và theo từng học sinh. */
export async function salaryHistory(
  db: D1Database,
  months: number,
  now = new Date(),
): Promise<SalaryHistory> {
  const list = lastMonths(vnMonth(now), months);
  const first = list[0]!;
  const [sessionRows, payRows] = await Promise.all([
    rows(
      db
        .prepare(
          `SELECT substr(s.date, 1, 7) AS month, s.student_id, u.display_name AS student_name,
             SUM(CASE WHEN s.status = 'done' THEN 1 ELSE 0 END) AS sessions, COALESCE(SUM(s.fee), 0) AS amount
           FROM sessions s JOIN users u ON u.id = s.student_id WHERE s.date >= ? GROUP BY month, s.student_id`,
        )
        .bind(`${first}-01`),
    ),
    rows(db.prepare('SELECT student_id, month FROM payments WHERE month >= ?').bind(first)),
  ]);
  const paid = new Set(payRows.map((r) => `${strOrNull(r.month)}|${r.student_id as string}`));
  const acc = new Map(list.map((m) => [m, { month: m, sessions: 0, amount: 0, paidAmount: 0 }]));
  const students = new Map<string, SalaryHistoryRow>();
  for (const r of sessionRows) {
    const a = acc.get(r.month as string);
    if (!a) continue;
    a.sessions += num(r.sessions);
    a.amount += num(r.amount);
    const id = r.student_id as string;
    const isPaid = paid.has(`${a.month}|${id}`);
    if (isPaid) a.paidAmount += num(r.amount);
    const st = students.get(id) ?? { studentId: id, studentName: r.student_name as string, months: list.map((month) => ({ month, sessions: 0, amount: 0, paid: false })) };
    st.months[list.indexOf(a.month)] = { month: a.month, sessions: num(r.sessions), amount: num(r.amount), paid: isPaid };
    students.set(id, st);
  }
  return { months: list.map((m) => acc.get(m)!), students: [...students.values()].sort((a, b) => a.studentName.localeCompare(b.studentName, 'vi')) };
}
