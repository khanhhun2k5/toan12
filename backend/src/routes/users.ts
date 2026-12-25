// /api/users — quản lý học sinh / phụ huynh (chỉ gia sư). Ngừng học thì khoá (active=false); xoá là xoá hẳn.
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { badRequest, conflict, forbidden, notFound, readJson, str, validation } from '../lib/http';
import { num, nowIso, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { hashPassword } from '../lib/password';
import { requireAuth, requireRole } from '../middleware/auth';
import { loadUsers } from '../services/users';
import { checkNewPassword, checkUsername } from './auth';

export const userRoutes = new Hono<AppEnv>();
userRoutes.use('*', requireAuth, requireRole('tutor'));

const optText = (v: unknown, max: number, label: string): string | null => {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') throw badRequest(`${label} không hợp lệ.`);
  const s = v.trim();
  if (s.length > max) throw badRequest(`${label} quá dài.`);
  return s || null;
};

/** Danh sách id học sinh hợp lệ (tồn tại, role student); trả về mảng đã khử trùng. */
async function checkChildIds(db: D1Database, v: unknown): Promise<string[]> {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw badRequest('Danh sách học sinh liên kết không hợp lệ.');
  const ids = [...new Set(v as string[])];
  if (ids.length > 50) throw badRequest('Một phụ huynh liên kết tối đa 50 học sinh.');
  if (ids.length === 0) return ids;
  const res = await db
    .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND id IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(ids))
    .first<Row>();
  if (Number(res?.n) !== ids.length) throw badRequest('Có học sinh liên kết không tồn tại.');
  return ids;
}

const linkStmts = (db: D1Database, parentId: string, childIds: string[]) =>
  childIds.map((sid) => db.prepare('INSERT INTO parent_student (parent_id, student_id) VALUES (?, ?)').bind(parentId, sid));

userRoutes.get('/', async (c) => {
  const role = c.req.query('role');
  if (role !== undefined && role !== 'student' && role !== 'parent') throw badRequest('Vai trò không hợp lệ.');
  const { students, parents } = await loadUsers(c.env.DB, role ? { role } : {});
  if (role === 'student') return c.json({ students });
  if (role === 'parent') return c.json({ parents });
  return c.json({ students, parents });
});

userRoutes.post('/', async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const role = body.role;
  if (role !== 'student' && role !== 'parent') throw badRequest('Vai trò phải là student hoặc parent.');
  const username = checkUsername(body.username);
  const password = checkNewPassword(body.password);
  const displayName = str(body.displayName);
  if (!displayName || displayName.length > 100) throw validation(['Tên hiển thị không được để trống (tối đa 100 ký tự).']);
  const school = role === 'student' ? optText(body.school, 200, 'Trường') : null;
  const note = role === 'student' ? optText(body.note, 2000, 'Ghi chú') : null;
  const phone = role === 'parent' ? optText(body.phone, 30, 'Số điện thoại') : null;
  const childIds = role === 'parent' ? await checkChildIds(db, body.childIds) : [];

  if (await db.prepare('SELECT 1 AS ok FROM users WHERE username = ?').bind(username).first()) {
    throw conflict('Tên đăng nhập đã tồn tại.');
  }
  const id = newId();
  const hash = await hashPassword(password);
  try {
    await db.batch([
      db
        .prepare(
          `INSERT INTO users (id, role, username, display_name, password_hash, active, phone, school, note, token_version, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, 0, ?)`,
        )
        .bind(id, role, username, displayName, hash, phone, school, note, nowIso()),
      ...linkStmts(db, id, childIds),
    ]);
  } catch (e) {
    if (String((e as Error).message).includes('UNIQUE')) throw conflict('Tên đăng nhập đã tồn tại.');
    throw e;
  }
  const { students, parents } = await loadUsers(db, { id });
  return c.json({ user: students[0] ?? parents[0] });
});

userRoutes.patch('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const body = await readJson(c);
  const target = await db.prepare('SELECT id, role FROM users WHERE id = ?').bind(id).first<Row>();
  if (!target) throw notFound('Không tìm thấy người dùng.');
  if (target.role === 'tutor') throw forbidden('Không thể sửa tài khoản gia sư ở đây.');

  const sets: string[] = [];
  const params: unknown[] = [];
  if (body.displayName !== undefined) {
    const name = str(body.displayName);
    if (!name || name.length > 100) throw validation(['Tên hiển thị không được để trống (tối đa 100 ký tự).']);
    sets.push('display_name = ?');
    params.push(name);
  }
  if (body.active !== undefined) {
    if (typeof body.active !== 'boolean') throw badRequest('Trạng thái hoạt động không hợp lệ.');
    sets.push('active = ?');
    params.push(body.active ? 1 : 0);
    if (!body.active) sets.push('token_version = token_version + 1'); // thu hồi mọi phiên đang đăng nhập
  }
  if (target.role === 'student') {
    if (body.school !== undefined) {
      sets.push('school = ?');
      params.push(optText(body.school, 200, 'Trường'));
    }
    if (body.note !== undefined) {
      sets.push('note = ?');
      params.push(optText(body.note, 2000, 'Ghi chú'));
    }
  } else if (body.phone !== undefined) {
    sets.push('phone = ?');
    params.push(optText(body.phone, 30, 'Số điện thoại'));
  }
  const replaceLinks = target.role === 'parent' && body.childIds !== undefined;
  const childIds = replaceLinks ? await checkChildIds(db, body.childIds) : [];

  const stmts: D1PreparedStatement[] = [];
  if (sets.length) stmts.push(db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).bind(...params, id));
  if (replaceLinks) {
    stmts.push(db.prepare('DELETE FROM parent_student WHERE parent_id = ?').bind(id), ...linkStmts(db, id, childIds));
  }
  if (stmts.length) await db.batch(stmts);
  const { students, parents } = await loadUsers(db, { id });
  return c.json({ user: students[0] ?? parents[0] });
});

/** Người dùng xoá được: tồn tại và không phải gia sư. */
async function deletable(db: D1Database, id: string): Promise<Row> {
  const target = await db.prepare('SELECT id, role FROM users WHERE id = ?').bind(id).first<Row>();
  if (!target) throw notFound('Không tìm thấy người dùng.');
  if (target.role === 'tutor') throw forbidden('Không thể xoá tài khoản gia sư.');
  return target;
}

/** Những gì sẽ mất nếu xoá, để hỏi lại gia sư trước khi xoá. */
userRoutes.get('/:id/usage', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  await deletable(db, id);
  const r = await db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM assignments WHERE student_id = ?1) AS assignments,
              (SELECT COUNT(*) FROM attempts WHERE student_id = ?1 AND submitted_at IS NOT NULL) AS submitted,
              (SELECT COUNT(*) FROM sessions WHERE student_id = ?1) AS sessions,
              (SELECT COUNT(*) FROM praises WHERE student_id = ?1) AS praises`,
    )
    .bind(id)
    .first<Row>();
  return c.json({ usage: { assignments: num(r?.assignments), submitted: num(r?.submitted), sessions: num(r?.sessions), praises: num(r?.praises) } });
});

/** Xoá hẳn. Khoá ngoại ON DELETE CASCADE xoá theo: liên kết, bài giao, bài làm, buổi học, học phí, lời khen. */
userRoutes.delete('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  await deletable(db, id);
  await db.prepare("DELETE FROM users WHERE id = ? AND role IN ('student', 'parent')").bind(id).run();
  return c.json({ ok: true });
});

userRoutes.post('/:id/reset-password', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const body = await readJson(c);
  const password = checkNewPassword(body.password);
  const target = await db.prepare('SELECT role FROM users WHERE id = ?').bind(id).first<Row>();
  if (!target) throw notFound('Không tìm thấy người dùng.');
  if (target.role === 'tutor') throw forbidden('Gia sư đổi mật khẩu ở mục Tài khoản.');
  const hash = await hashPassword(password);
  await db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').bind(hash, id).run();
  return c.json({ ok: true });
});
