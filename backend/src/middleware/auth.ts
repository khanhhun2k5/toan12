// Xác thực + phân quyền.
import type { Context, MiddlewareHandler } from 'hono';
import type { Role } from '@toan12/shared';
import type { AppEnv, AuthUser } from '../env';
import { forbidden, notFound, unauthenticated } from '../lib/http';
import { num, type Row } from '../lib/db';
import { readSession } from '../lib/session';

/** Đọc cookie, verify JWT, nạp user từ DB: phải active=1 và token_version khớp. */
export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const payload = await readSession(c, c.env.JWT_SECRET);
  if (!payload) throw unauthenticated();
  const row = await c.env.DB.prepare(
    'SELECT id, role, username, display_name, token_version FROM users WHERE id = ? AND active = 1',
  )
    .bind(payload.sub)
    .first<Row>();
  if (!row || num(row.token_version) !== payload.tv) throw unauthenticated('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  const user: AuthUser = {
    id: row.id as string,
    role: row.role as Role,
    username: row.username as string,
    displayName: row.display_name as string,
    tokenVersion: num(row.token_version),
  };
  c.set('user', user);
  await next();
};

export function requireRole(...roles: Role[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (!roles.includes(c.get('user').role)) throw forbidden();
    await next();
  };
}

/**
 * canViewStudent: gia sư; chính học sinh đó; phụ huynh có liên kết trong parent_student.
 * Ném 403 nếu không được xem; với gia sư, 404 nếu id không phải học sinh.
 */
export async function assertCanViewStudent(c: Context<AppEnv>, studentId: string): Promise<void> {
  const user = c.get('user');
  const db = c.env.DB;
  if (user.role === 'tutor') {
    const r = await db.prepare("SELECT 1 AS ok FROM users WHERE id = ? AND role = 'student'").bind(studentId).first();
    if (!r) throw notFound('Không tìm thấy học sinh.');
    return;
  }
  if (user.role === 'student') {
    if (user.id !== studentId) throw forbidden();
    return;
  }
  const link = await db
    .prepare('SELECT 1 AS ok FROM parent_student WHERE parent_id = ? AND student_id = ?')
    .bind(user.id, studentId)
    .first();
  if (!link) throw forbidden();
}

/**
 * Điều kiện SQL giới hạn theo học sinh được phép xem, cho các endpoint danh sách.
 * - gia sư: tất cả (hoặc đúng `studentId` nếu có)
 * - học sinh: chỉ chính mình (bỏ qua studentId)
 * - phụ huynh: `studentId` (phải được xem) hoặc mọi con đã liên kết
 */
export async function studentScope(
  c: Context<AppEnv>,
  studentId: string | undefined,
  col: string,
): Promise<{ where: string; params: unknown[] }> {
  const user = c.get('user');
  if (user.role === 'student') return { where: `${col} = ?`, params: [user.id] };
  if (studentId) {
    await assertCanViewStudent(c, studentId);
    return { where: `${col} = ?`, params: [studentId] };
  }
  if (user.role === 'parent') {
    return { where: `${col} IN (SELECT student_id FROM parent_student WHERE parent_id = ?)`, params: [user.id] };
  }
  return { where: '1 = 1', params: [] };
}
