// Chống dò mật khẩu: đếm lần sai trong cửa sổ 15 phút theo
//  - IP (IPv6 gộp về dải /64, vì một máy chủ thường có cả dải /64 để đổi địa chỉ liên tục): tối đa MAX_IP_FAILS;
//  - tên đăng nhập trên mọi IP: tối đa MAX_USER_FAILS (trần mềm, cao, chặn dò phân tán nhiều IP).
// Bảng login_ip_attempts dùng chung, khoá "ip:<...>" hoặc "user:<...>".
import type { Context } from 'hono';
import { rateLimited } from './http';
import type { Row } from './db';

export const MAX_IP_FAILS = 30;
export const MAX_USER_FAILS = 50;
export const IP_WINDOW_MS = 15 * 60 * 1000;

/** IPv6 → 4 nhóm đầu (/64); IPv4 giữ nguyên. */
export function normalizeIp(ip: string): string {
  if (!ip.includes(':')) return ip;
  // IPv4 viết dạng IPv6 (::ffff:1.2.3.4) → tính như IPv4
  const v4 = /(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (v4) return v4[1]!;
  const [head = '', tail = ''] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = ip.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/** IP thật của client (Cloudflare đặt CF-Connecting-IP); chạy local/test không có thì dùng nhãn chung. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clientIp(c: Context<any>): string {
  const raw = (c.req.header('CF-Connecting-IP') ?? '').trim().slice(0, 64);
  return raw ? normalizeIp(raw) : 'unknown';
}

export const ipKey = (ip: string) => `ip:${ip}`;
export const userKey = (username: string) => `user:${username}`;

/** Ném 429 nếu khoá đã sai quá `max` lần trong cửa sổ hiện tại. */
export async function assertAllowed(db: D1Database, key: string, max: number, message: (mins: number) => string, now = Date.now()): Promise<void> {
  const r = await db.prepare('SELECT fails, window_start FROM login_ip_attempts WHERE ip = ?').bind(key).first<Row>();
  if (!r) return;
  const start = Date.parse(r.window_start as string);
  if (now - start < IP_WINDOW_MS && Number(r.fails) >= max) {
    throw rateLimited(message(Math.max(1, Math.ceil((start + IP_WINDOW_MS - now) / 60000))));
  }
}

export const assertIpAllowed = (db: D1Database, ip: string, now = Date.now()) =>
  assertAllowed(db, ipKey(ip), MAX_IP_FAILS, (m) => `Có quá nhiều lần thử sai từ mạng này. Vui lòng thử lại sau ${m} phút.`, now);

export const assertUserAllowed = (db: D1Database, username: string, now = Date.now()) =>
  assertAllowed(db, userKey(username), MAX_USER_FAILS, (m) => `Tài khoản này đang bị thử mật khẩu quá nhiều. Vui lòng thử lại sau ${m} phút.`, now);

/** Ghi một lần sai cho khoá: hết cửa sổ thì bắt đầu đếm lại từ 1. */
export function recordFailure(db: D1Database, key: string, now = Date.now()): D1PreparedStatement {
  const nowIso = new Date(now).toISOString();
  const cutoff = new Date(now - IP_WINDOW_MS).toISOString();
  return db
    .prepare(
      `INSERT INTO login_ip_attempts (ip, fails, window_start) VALUES (?1, 1, ?2)
       ON CONFLICT(ip) DO UPDATE SET
         fails = CASE WHEN window_start < ?3 THEN 1 ELSE fails + 1 END,
         window_start = CASE WHEN window_start < ?3 THEN ?2 ELSE window_start END`,
    )
    .bind(key, nowIso, cutoff);
}

export const recordIpFailure = (db: D1Database, ip: string, now = Date.now()) => recordFailure(db, ipKey(ip), now);
export const recordUserFailure = (db: D1Database, username: string, now = Date.now()) => recordFailure(db, userKey(username), now);
