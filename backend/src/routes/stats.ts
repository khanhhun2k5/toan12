// /api/stats — thống kê cho học sinh (gia sư / PH / HS) và tổng quan gia sư.
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { badRequest } from '../lib/http';
import { assertCanViewStudent, requireAuth, requireRole } from '../middleware/auth';
import { learningData, tutorOverview } from '../services/stats';

export const statsRoutes = new Hono<AppEnv>();
statsRoutes.use('*', requireAuth);

statsRoutes.get('/student/:id', async (c) => {
  const id = c.req.param('id');
  await assertCanViewStudent(c, id);
  const months = Math.floor(Number(c.req.query('months') ?? 24));
  if (!Number.isFinite(months) || months < 1 || months > 24) throw badRequest('Số tháng từ 1 đến 24.');
  return c.json(await learningData(c.env.DB, id, months));
});

statsRoutes.get('/overview', requireRole('tutor'), async (c) => c.json(await tutorOverview(c.env.DB)));
