// Kiểu môi trường Worker + biến Hono dùng chung.
import type { Role } from '@toan12/shared';

export interface Bindings {
  DB: D1Database;
  ASSETS: Fetcher;
  JWT_SECRET: string;
  SETUP_TOKEN: string;
  /** Secret: khoá Google AI Studio cho trợ lý sinh câu hỏi (không có thì tính năng AI tắt) */
  GEMINI_API_KEY?: string;
  /** Tên model Gemini, mặc định gemini-3.8-flash */
  GEMINI_MODEL?: string;
  /** Số lượt sinh tối đa mỗi ngày (mặc định 20) */
  AI_DAILY_LIMIT?: string;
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
