// /api/praises — gia sư gửi lời khen cho học sinh.
import { Hono } from 'hono';
import type { Praise } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson, str } from '../lib/http';
import { nowIso } from '../lib/db';
import { newId } from '../lib/ids';
import { requireAuth, requireRole } from '../middleware/auth';

export const praiseRoutes = new Hono<AppEnv>();
praiseRoutes.use('*', requireAuth, requireRole('tutor'));

const STICKERS = ['star', 'rocket', 'medal', 'heart', 'fire'];

praiseRoutes.post('/', async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const studentId = str(body.studentId);
  const message = str(body.message);
  const sticker = typeof body.sticker === 'string' ? body.sticker : '';
  if (!studentId) throw badRequest('Chọn học sinh.');
  if (!message) throw badRequest('Nhập lời khen.');
  if (message.length > 300) throw badRequest('Lời khen tối đa 300 ký tự.');
  if (!STICKERS.includes(sticker)) throw badRequest('Sticker không hợp lệ.');
  if (!(await db.prepare("SELECT 1 AS ok FROM users WHERE id = ? AND role = 'student'").bind(studentId).first())) {
    throw notFound('Không tìm thấy học sinh.');
  }
  const praise: Praise = { id: newId(), studentId, message, sticker, createdAt: nowIso() };
  await db
    .prepare('INSERT INTO praises (id, student_id, message, sticker, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(praise.id, praise.studentId, praise.message, praise.sticker, praise.createdAt)
    .run();
  return c.json({ praise });
});
