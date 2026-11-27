// /api/salary (+ /api/settings) — kết toán học phí theo tháng.
import { Hono } from 'hono';
import { isMonth, vnMonth } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson, str } from '../lib/http';
import { nowIso } from '../lib/db';
import { assertCanViewStudent, requireAuth, requireRole } from '../middleware/auth';
import { buildSalaryMonth, getFee, salaryHistory, setFee } from '../services/salary';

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
  return c.json({ months: await salaryHistory(c.env.DB, months) });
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

settingsRoutes.get('/', async (c) => c.json({ feePerSession: await getFee(c.env.DB) }));

settingsRoutes.put('/', async (c) => {
  const body = await readJson(c);
  const fee = body.feePerSession;
  if (typeof fee !== 'number' || !Number.isInteger(fee) || fee < 0 || fee > 100_000_000) {
    throw badRequest('Học phí mỗi buổi phải là số nguyên từ 0 đến 100 000 000.');
  }
  await setFee(c.env.DB, fee);
  return c.json({ feePerSession: fee });
});
