// /api/salary (+ /api/settings) — kết toán học phí theo tháng.
import { Hono } from 'hono';
import { isMonth, parseTeachingDays, vnMonth } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson, str } from '../lib/http';
import { nowIso } from '../lib/db';
import { assertCanViewStudent, requireAuth, requireRole } from '../middleware/auth';
import { MAX_PAYMENT_INFO, MAX_QR_CHARS, buildSalaryMonth, getFee, getPaymentInfo, getPaymentQr, getTeachingDays, salaryHistory, setFee, setPaymentInfo, setPaymentQr, setTeachingDays } from '../services/salary';
import { buildFeeReport } from '../services/feeReport';

export const salaryRoutes = new Hono<AppEnv>();
export const settingsRoutes = new Hono<AppEnv>();
salaryRoutes.use('*', requireAuth);
settingsRoutes.use('*', requireAuth, requireRole('tutor'));

function monthParam(v: string | undefined): string {
  const m = v || vnMonth();
  if (!isMonth(m)) throw badRequest('Tháng phải có dạng YYYY-MM.');
  return m;
}

salaryRoutes.get('/', requireRole('tutor'), async (c) => c.json(await buildSalaryMonth(c.env.DB, monthParam(c.req.query('month')))));

salaryRoutes.get('/history', requireRole('tutor'), async (c) => {
  const months = Math.floor(Number(c.req.query('months') ?? 12));
  if (!Number.isFinite(months) || months < 1 || months > 36) throw badRequest('Số tháng từ 1 đến 36.');
  return c.json(await salaryHistory(c.env.DB, months));
});

salaryRoutes.get('/student/:id', async (c) => {
  const id = c.req.param('id');
  await assertCanViewStudent(c, id);
  return c.json(await buildSalaryMonth(c.env.DB, monthParam(c.req.query('month')), id));
});

salaryRoutes.put('/payments', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const studentId = str(body.studentId);
  const month = typeof body.month === 'string' ? body.month : '';
  if (!studentId) throw badRequest('Chọn học sinh.');
  if (!isMonth(month)) throw badRequest('Tháng phải có dạng YYYY-MM.');
  if (typeof body.paid !== 'boolean') throw badRequest('Trường paid phải là true hoặc false.');
  if (!(await db.prepare("SELECT 1 AS ok FROM users WHERE id = ? AND role = 'student'").bind(studentId).first())) {
    throw notFound('Không tìm thấy học sinh.');
  }
  if (body.paid) {
    const current = await buildSalaryMonth(db, month, studentId);
    const amount = current.rows[0]?.amount ?? 0;
    await db
      .prepare(
        `INSERT INTO payments (student_id, month, amount, paid_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(student_id, month) DO UPDATE SET amount = excluded.amount`,
      )
      .bind(studentId, month, amount, nowIso())
      .run();
  } else {
    await db.prepare('DELETE FROM payments WHERE student_id = ? AND month = ?').bind(studentId, month).run();
  }
  return c.json(await buildSalaryMonth(db, month));
});

// Báo cáo học phí tháng gửi phụ huynh (chỉ gia sư tạo).
salaryRoutes.get('/report', requireRole('tutor'), async (c) => {
  const studentId = c.req.query('studentId') ?? '';
  if (!studentId) throw badRequest('Chọn học sinh.');
  const report = await buildFeeReport(c.env.DB, studentId, monthParam(c.req.query('month')));
  if (!report) throw notFound('Không tìm thấy học sinh.');
  return c.json(report);
});

const settingsBody = async (db: D1Database) => ({ feePerSession: await getFee(db), paymentInfo: await getPaymentInfo(db), teachingDays: await getTeachingDays(db) });

settingsRoutes.get('/', async (c) => c.json(await settingsBody(c.env.DB)));

settingsRoutes.get('/payment-qr', async (c) => c.json({ image: await getPaymentQr(c.env.DB) }));

// Chỉ nhận ảnh điểm (không nhận SVG vì có thể chứa mã chạy được). null = gỡ mã QR.
settingsRoutes.put('/payment-qr', async (c) => {
  const { image } = await readJson(c);
  if (image !== null && (typeof image !== 'string' || image.length > MAX_QR_CHARS || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image))) {
    throw badRequest('Ảnh mã QR phải là PNG, JPG hoặc WebP, tối đa khoảng 500 KB.');
  }
  await setPaymentQr(c.env.DB, image as string | null);
  return c.json({ image: await getPaymentQr(c.env.DB) });
});

// Chỉ cập nhật trường có trong body.
settingsRoutes.put('/', async (c) => {
  const body = await readJson(c);
  if (!('feePerSession' in body) && !('paymentInfo' in body) && !('teachingDays' in body)) throw badRequest('Không có thông tin nào để lưu.');
  // Kiểm tra lịch trước khi ghi bất cứ trường nào
  const days = 'teachingDays' in body ? parseTeachingDays(body.teachingDays) : undefined;
  if (days === null) throw badRequest('Lịch dạy cố định không hợp lệ.');
  if ('feePerSession' in body) {
    const fee = body.feePerSession;
    if (typeof fee !== 'number' || !Number.isInteger(fee) || fee < 0 || fee > 100_000_000) {
      throw badRequest('Học phí mỗi buổi phải là số nguyên từ 0 đến 100 000 000.');
    }
    await setFee(c.env.DB, fee);
  }
  if ('paymentInfo' in body) {
    if (typeof body.paymentInfo !== 'string' || body.paymentInfo.length > MAX_PAYMENT_INFO) {
      throw badRequest(`Thông tin nhận tiền tối đa ${MAX_PAYMENT_INFO} ký tự.`);
    }
    await setPaymentInfo(c.env.DB, body.paymentInfo.trim());
  }
  if (days) await setTeachingDays(c.env.DB, days);
  return c.json(await settingsBody(c.env.DB));
});
