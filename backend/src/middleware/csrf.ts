// Chống CSRF: request ghi phải có header X-Requested-With: fetch (form cross-site không thể tự đặt header này).
import type { MiddlewareHandler } from 'hono';
import { forbidden } from '../lib/http';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

export const csrf: MiddlewareHandler = async (c, next) => {
  if (!SAFE.has(c.req.method) && c.req.header('X-Requested-With') !== 'fetch') {
    throw forbidden('Yêu cầu bị từ chối (thiếu header X-Requested-With).');
  }
  await next();
};
