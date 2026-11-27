// Kiểu môi trường Worker + biến Hono dùng chung.
import type { Role } from '@toan12/shared';

export interface Bindings {
  DB: D1Database;
  ASSETS: Fetcher;
  JWT_SECRET: string;
  SETUP_TOKEN: string;
}

/** Người dùng đã xác thực, nạp từ DB ở mỗi request. */
export interface AuthUser {
  id: string;
  role: Role;
  username: string;
  displayName: string;
  tokenVersion: number;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: { user: AuthUser };
}
