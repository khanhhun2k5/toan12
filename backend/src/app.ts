// Ứng dụng Hono (basePath /api): middleware, route, xử lý lỗi. Điểm vào Worker ở ./index.ts.
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { ApiError } from '@toan12/shared';
import type { AppEnv, Bindings } from './env';
import { HttpError } from './lib/http';
import { csrf } from './middleware/csrf';
import { aiRoutes } from './routes/ai';
import { assignmentRoutes } from './routes/assignments';
import { attemptRoutes } from './routes/attempts';
import { authRoutes } from './routes/auth';
import { examRoutes } from './routes/exams';
import { parentRoutes } from './routes/parent';
import { oralReviews } from './routes/oralReviews';
import { praiseRoutes } from './routes/praises';
import { progressRoutes } from './routes/progress';
import { questionRoutes } from './routes/questions';
import { salaryRoutes, settingsRoutes } from './routes/salary';
import { sessionRoutes } from './routes/sessions';
import { statsRoutes } from './routes/stats';
import { userRoutes } from './routes/users';

const MAX_BODY_BYTES = 2 * 1024 * 1024;

export const app = new Hono<AppEnv>().basePath('/api');

// Header bảo mật cho mọi phản hồi /api (kể cả lỗi).
app.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'same-origin');
  c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  c.header('X-Frame-Options', 'DENY');
  await next();
});
app.use(
  '*',
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json<ApiError>({ error: 'Nội dung gửi lên quá lớn (tối đa 2 MB).', code: 'PAYLOAD_TOO_LARGE' }, 413),
  }),
);
app.use('*', csrf);

app.route('/auth', authRoutes);
app.route('/users', userRoutes);
app.route('/questions', questionRoutes);
app.route('/exams', examRoutes);
app.route('/assignments', assignmentRoutes);
app.route('/attempts', attemptRoutes);
app.route('/sessions', sessionRoutes);
app.route('/salary', salaryRoutes);
app.route('/settings', settingsRoutes);
app.route('/praises', praiseRoutes);
app.route('/progress', progressRoutes);
app.route('/stats', statsRoutes);
app.route('/parent', parentRoutes);
app.route('/oral-reviews', oralReviews);
app.route('/ai', aiRoutes);

app.notFound((c) => c.json<ApiError>({ error: 'Không tìm thấy đường dẫn.', code: 'NOT_FOUND' }, 404));

app.onError((err, c) => {
  if (err instanceof HttpError) {
    const body: ApiError & { errors?: string[] } & Record<string, unknown> = { error: err.message, code: err.code, ...err.extra };
    if (err.errors) body.errors = err.errors;
    return c.json(body, err.status);
  }
  if (err instanceof HTTPException) {
    return c.json<ApiError>({ error: 'Yêu cầu không hợp lệ.', code: 'BAD_REQUEST' }, err.status as 400);
  }
  // Chỉ ghi log nội bộ, không lộ stack/chi tiết ra ngoài.
  console.error('Lỗi không mong đợi:', err instanceof Error ? err.message : String(err));
  return c.json<ApiError>({ error: 'Lỗi máy chủ, vui lòng thử lại sau.', code: 'INTERNAL' }, 500);
});

