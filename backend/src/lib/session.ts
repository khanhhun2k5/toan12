// Phiên đăng nhập: JWT HS256 trong cookie `sid` (HttpOnly; Secure; SameSite=Lax; 30 ngày).
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import type { Role } from '@toan12/shared';

export const COOKIE_NAME = 'sid';
export const SESSION_SECONDS = 30 * 24 * 3600;

export interface SessionPayload {
  sub: string;
  role: Role;
  tv: number;
  exp: number;
}

export async function issueSession(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  c: Context<any>,
  secret: string,
  user: { id: string; role: Role; tokenVersion: number },
): Promise<void> {
  if (!secret) throw new Error('Thiếu JWT_SECRET');
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = await sign({ sub: user.id, role: user.role, tv: user.tokenVersion, exp }, secret, 'HS256');
  setCookie(c, COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clearSession(c: Context<any>): void {
  deleteCookie(c, COOKIE_NAME, { path: '/', secure: true });
}

/** Trả payload hợp lệ hoặc null (thiếu cookie, sai chữ ký, hết hạn, sai kiểu). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readSession(c: Context<any>, secret: string): Promise<SessionPayload | null> {
  const token = getCookie(c, COOKIE_NAME);
  if (!token || !secret) return null;
  try {
    const p = (await verify(token, secret, 'HS256')) as unknown as Partial<SessionPayload>;
    if (typeof p.sub !== 'string' || typeof p.tv !== 'number' || typeof p.role !== 'string') return null;
    return p as SessionPayload;
  } catch {
    return null;
  }
}
