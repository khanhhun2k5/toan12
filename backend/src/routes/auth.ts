// /api/auth: thiết lập lần đầu, đăng nhập, đăng xuất, đổi mật khẩu.
// Chống dò mật khẩu: khoá 15 phút sau 5 lần sai theo cặp (tên đăng nhập, IP), tối đa 30 lần sai/IP (IPv6 tính cả dải /64)
// và 50 lần sai/tài khoản trên mọi IP trong 15 phút.
// Khoá theo cặp nên kẻ xấu gõ sai từ máy khác không khoá được chủ tài khoản.
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { rowToUser, type Row, num } from '../lib/db';
import { badRequest, forbidden, HttpError, rateLimited, readJson, safeEqual, str, unauthenticated, validation } from '../lib/http';
import { newId } from '../lib/ids';
import { dummyVerify, hashPassword, verifyPassword } from '../lib/password';
import { clearSession, issueSession } from '../lib/session';
import { requireAuth } from '../middleware/auth';
import { assertIpAllowed, assertUserAllowed, clientIp, recordIpFailure, recordUserFailure } from '../lib/ipLimit';

export const authRoutes = new Hono<AppEnv>();

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;
export const MIN_PASSWORD = 6;
export const MAX_PASSWORD = 200;
const GENERIC_LOGIN_ERROR = 'Tên đăng nhập hoặc mật khẩu không đúng.';

export function checkNewPassword(p: unknown): string {
  if (typeof p !== 'string' || p.length < MIN_PASSWORD) throw badRequest(`Mật khẩu phải có ít nhất ${MIN_PASSWORD} ký tự.`);
  if (p.length > MAX_PASSWORD) throw badRequest('Mật khẩu quá dài.');
  return p;
}

export function checkUsername(v: unknown): string {
  const u = str(v).toLowerCase();
  if (!USERNAME_RE.test(u)) throw badRequest('Tên đăng nhập gồm 3–32 ký tự a-z, 0-9, dấu chấm, gạch dưới hoặc gạch ngang.');
  return u;
}

authRoutes.get('/setup-status', async (c) => {
  const r = await c.env.DB.prepare("SELECT 1 AS ok FROM users WHERE role = 'tutor' LIMIT 1").first();
  return c.json({ needsSetup: !r });
});

authRoutes.post('/setup', async (c) => {
  const body = await readJson(c);
  const expected = c.env.SETUP_TOKEN ?? '';
  const token = typeof body.token === 'string' ? body.token : '';
  const ip = clientIp(c);
  await assertIpAllowed(c.env.DB, ip);
  // SETUP_TOKEN rỗng → luôn từ chối. Sai mã cũng tính vào trần theo IP (chống dò mã).
  if (!expected || !safeEqual(token, expected)) {
    await recordIpFailure(c.env.DB, ip).run();
    throw forbidden('Mã thiết lập không đúng.');
  }
  const username = checkUsername(body.username);
  const password = checkNewPassword(body.password);
  const displayName = str(body.displayName);
  if (!displayName || displayName.length > 100) throw validation(['Tên hiển thị không được để trống (tối đa 100 ký tự).']);

  const id = newId();
  const now = new Date().toISOString();
  const hash = await hashPassword(password);
  // INSERT có điều kiện: hai request setup đồng thời không thể cùng tạo gia sư.
  const res = await c.env.DB.prepare(
    `INSERT INTO users (id, role, username, display_name, password_hash, active, token_version, created_at)
     SELECT ?, 'tutor', ?, ?, ?, 1, 0, ?
     WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'tutor')`,
  )
    .bind(id, username, displayName, hash, now)
    .run();
  if (res.meta.changes === 0) throw forbidden('Hệ thống đã được thiết lập, không thể tạo lại tài khoản gia sư.');
  await issueSession(c, c.env.JWT_SECRET, { id, role: 'tutor', tokenVersion: 0 });
  const row = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<Row>();
  return c.json({ user: rowToUser(row!) });
});

authRoutes.post('/login', async (c) => {
  const body = await readJson(c);
  const username = str(body.username).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password) throw badRequest('Nhập tên đăng nhập và mật khẩu.');
  if (username.length > 64 || password.length > MAX_PASSWORD) throw unauthenticated(GENERIC_LOGIN_ERROR);

  const db = c.env.DB;
  const ip = clientIp(c);
  await assertIpAllowed(db, ip);
  await assertUserAllowed(db, username);
  const key = `${username}|${ip}`;
  const [attRes, userRes] = await db.batch<Row>([
    db.prepare('SELECT fails, locked_until FROM login_attempts WHERE username = ?').bind(key),
    db.prepare('SELECT * FROM users WHERE username = ?').bind(username),
  ]);
  const att = attRes!.results[0];
  const user = userRes!.results[0];
  const now = Date.now();
  if (att?.locked_until && Date.parse(att.locked_until as string) > now) {
    const mins = Math.ceil((Date.parse(att.locked_until as string) - now) / 60000);
    throw rateLimited(`Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${mins} phút.`);
  }

  // Luôn chạy PBKDF2 (thật hoặc giả) để thời gian phản hồi không lộ user có tồn tại hay không.
  let ok = false;
  if (user && num(user.active) === 1) ok = await verifyPassword(password, user.password_hash as string);
  else await dummyVerify(password);

  if (!ok) {
    const lockedUntil = new Date(now + LOCK_MS).toISOString();
    const [, lock] = await db.batch([
      db
        .prepare(
          `INSERT INTO login_attempts (username, fails, locked_until) VALUES (?, 1, NULL)
           ON CONFLICT(username) DO UPDATE SET fails = fails + 1`,
        )
        .bind(key),
      // Đủ 5 lần sai → khoá và đặt lại bộ đếm (sau khi hết khoá được thử lại từ đầu).
      db.prepare('UPDATE login_attempts SET fails = 0, locked_until = ? WHERE username = ? AND fails >= ?').bind(lockedUntil, key, MAX_FAILS),
      recordIpFailure(db, ip, now),
      recordUserFailure(db, username, now),
    ]);
    if (lock!.meta.changes > 0) throw rateLimited('Đăng nhập sai quá nhiều lần. Tài khoản bị khoá 15 phút.');
    throw unauthenticated(GENERIC_LOGIN_ERROR);
  }

  if (att) await db.prepare('DELETE FROM login_attempts WHERE username = ?').bind(key).run();
  await issueSession(c, c.env.JWT_SECRET, { id: user!.id as string, role: user!.role as 'tutor', tokenVersion: num(user!.token_version) });
  return c.json({ user: rowToUser(user!) });
});

authRoutes.post('/logout', requireAuth, (c) => {
  clearSession(c);
  return c.json({ ok: true });
});

authRoutes.get('/me', requireAuth, async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(c.get('user').id).first<Row>();
  return c.json({ user: rowToUser(row!) });
});

authRoutes.put('/password', requireAuth, async (c) => {
  const body = await readJson(c);
  const oldPassword = typeof body.oldPassword === 'string' ? body.oldPassword : '';
  const newPassword = checkNewPassword(body.newPassword);
  const me = c.get('user');
  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(me.id).first<Row>();
  if (!row || !oldPassword || !(await verifyPassword(oldPassword, row.password_hash as string))) {
    throw new HttpError(400, 'Mật khẩu hiện tại không đúng.', 'VALIDATION', ['Mật khẩu hiện tại không đúng.']);
  }
  const hash = await hashPassword(newPassword);
  // Tăng token_version → mọi phiên cũ (kể cả thiết bị khác) bị thu hồi; cấp cookie mới cho phiên này.
  await c.env.DB.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').bind(hash, me.id).run();
  await issueSession(c, c.env.JWT_SECRET, { id: me.id, role: me.role, tokenVersion: me.tokenVersion + 1 });
  return c.json({ ok: true });
});
