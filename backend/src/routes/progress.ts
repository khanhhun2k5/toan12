// /api/progress/:studentId — XP, cấp, chuỗi, huy hiệu, lời khen gần nhất.
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { assertCanViewStudent, requireAuth } from '../middleware/auth';
import { loadProgress } from '../services/rewardFacts';

export const progressRoutes = new Hono<AppEnv>();
progressRoutes.use('*', requireAuth);

progressRoutes.get('/:studentId', async (c) => {
  const id = c.req.param('studentId');
  await assertCanViewStudent(c, id);
  const progress = (await loadProgress(c.env.DB, [id])).get(id)!;
  return c.json(progress);
});
