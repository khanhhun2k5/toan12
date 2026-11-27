// Lỗi HTTP có kiểu + các helper đọc request.
import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export class HttpError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    message: string,
    public code: string,
    public errors?: string[],
    /** Trường bổ sung đưa vào body (vd attemptId khi 409). */
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string) => new HttpError(400, msg, 'VALIDATION', [msg]);
export const validation = (errors: string[]) =>
  new HttpError(400, errors.slice(0, 3).join(' ') || 'Dữ liệu không hợp lệ.', 'VALIDATION', errors);
export const unauthenticated = (msg = 'Bạn cần đăng nhập.') => new HttpError(401, msg, 'UNAUTHENTICATED');
export const forbidden = (msg = 'Bạn không có quyền thực hiện thao tác này.') => new HttpError(403, msg, 'FORBIDDEN');
export const notFound = (msg = 'Không tìm thấy dữ liệu.') => new HttpError(404, msg, 'NOT_FOUND');
export const conflict = (msg: string, extra?: Record<string, unknown>) => new HttpError(409, msg, 'CONFLICT', undefined, extra);
export const rateLimited = (msg: string) => new HttpError(429, msg, 'RATE_LIMITED');

/** Đọc body JSON dạng object; sai định dạng → 400 tiếng Việt. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readJson(c: Context<any>): Promise<Record<string, unknown>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw badRequest('Nội dung gửi lên không phải JSON hợp lệ.');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw badRequest('Nội dung gửi lên phải là một đối tượng JSON.');
  return raw as Record<string, unknown>;
}

export function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

/** Phân trang ?page=&pageSize= (pageSize ≤ 100). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parsePaging(c: Context<any>): { page: number; pageSize: number; offset: number } {
  const page = Math.max(1, Math.floor(Number(c.req.query('page') ?? 1)) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.floor(Number(c.req.query('pageSize') ?? 20)) || 20));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** So sánh chuỗi thời gian hằng (độ dài khác nhau vẫn duyệt hết chuỗi dài hơn). */
export function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  const n = Math.max(ea.length, eb.length);
  for (let i = 0; i < n; i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}
