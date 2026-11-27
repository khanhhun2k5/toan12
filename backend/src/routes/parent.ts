// /api/parent/children — dashboard phụ huynh: các con + tiến độ + điểm gần nhất + BTVN chưa nộp.
import { Hono } from 'hono';
import { computeRewards, type StudentInfo } from '@toan12/shared';
import type { AppEnv } from '../env';
import { num, rowToStudent, type Row } from '../lib/db';
import { requireAuth, requireRole } from '../middleware/auth';
import { loadFacts, loadPraises, toProgress } from '../services/rewardFacts';

export const parentRoutes = new Hono<AppEnv>();
parentRoutes.use('*', requireAuth, requireRole('parent'));

parentRoutes.get('/children', async (c) => {
  const db = c.env.DB;
  const me = c.get('user');
  const kidRes = await db
    .prepare(
      `SELECT u.* FROM users u JOIN parent_student ps ON ps.student_id = u.id
       WHERE ps.parent_id = ? AND u.role = 'student' AND u.active = 1`,
    )
    .bind(me.id)
    .all<Row>();
  const kids = kidRes.results;
  const ids = kids.map((k) => k.id as string);
  const [facts, praises, pendingRes] = await Promise.all([
    loadFacts(db, ids),
    loadPraises(db, ids),
    ids.length
      ? db
          .prepare(
            `SELECT a.student_id, COUNT(*) AS n FROM assignments a LEFT JOIN attempts t ON t.assignment_id = a.id
             WHERE a.deleted = 0 AND a.kind = 'homework' AND t.submitted_at IS NULL
               AND a.student_id IN (SELECT value FROM json_each(?)) GROUP BY a.student_id`,
          )
          .bind(JSON.stringify(ids))
          .all<Row>()
      : Promise.resolve({ results: [] as Row[] }),
  ]);
  const pending = new Map(pendingRes.results.map((r) => [r.student_id as string, num(r.n)]));
  const children = kids
    .map((k) => {
      const id = k.id as string;
      const f = facts.get(id) ?? [];
      // Phụ huynh chỉ thấy chính mình trong parentIds (không lộ id phụ huynh khác của cùng học sinh).
      const info: StudentInfo = rowToStudent(k, [me.id]);
      return {
        ...info,
        progress: toProgress(id, computeRewards(f), praises.get(id) ?? []),
        lastScore10: f.length ? f[f.length - 1]!.score10 : null,
        pendingHomework: pending.get(id) ?? 0,
      };
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName, 'vi'));
  return c.json({ children });
});
