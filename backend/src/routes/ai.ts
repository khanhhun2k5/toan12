// /api/ai: trợ lý sinh câu hỏi (chỉ gia sư). Trần lượt gọi/ngày để không đốt hết hạn mức Gemini.
import { Hono } from 'hono';
import { LIMITS, vnDate, type Level } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, HttpError, rateLimited, readJson, str } from '../lib/http';
import { num, type Row } from '../lib/db';
import { requireAuth, requireRole } from '../middleware/auth';
import { DEFAULT_MODEL, MAX_PER_CALL, generateQuestions, type GenerateRequest } from '../services/gemini';

export const aiRoutes = new Hono<AppEnv>();
aiRoutes.use('*', requireAuth, requireRole('tutor'));

const DEFAULT_DAILY_LIMIT = 20;
const MAX_NOTES = 1000;

function dailyLimit(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_DAILY_LIMIT;
}

aiRoutes.get('/status', async (c) => {
  const limit = dailyLimit(c.env.AI_DAILY_LIMIT);
  const r = await c.env.DB.prepare('SELECT calls FROM ai_usage WHERE day = ?').bind(vnDate()).first<Row>();
  return c.json({ configured: !!c.env.GEMINI_API_KEY, model: c.env.GEMINI_MODEL || DEFAULT_MODEL, used: num(r?.calls), limit });
});

function parseRequest(b: Record<string, unknown>): GenerateRequest {
  const topic = str(b.topic);
  if (!topic) throw badRequest('Nhập chủ đề cần sinh câu hỏi.');
  if (topic.length > LIMITS.topic) throw badRequest('Tên chủ đề quá dài.');
  const subtopic = str(b.subtopic);
  if (subtopic.length > LIMITS.topic) throw badRequest('Tên dạng bài quá dài.');
  const notes = str(b.notes);
  if (notes.length > MAX_NOTES) throw badRequest(`Yêu cầu thêm tối đa ${MAX_NOTES} ký tự.`);
  const c = (b.counts ?? {}) as Record<string, unknown>;
  const n = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : NaN);
  const counts = { mcq: n(c.mcq ?? 0), tf: n(c.tf ?? 0), short: n(c.short ?? 0) };
  if (Object.values(counts).some(Number.isNaN)) throw badRequest('Số câu không hợp lệ.');
  const total = counts.mcq + counts.tf + counts.short;
  if (total < 1 || total > MAX_PER_CALL) throw badRequest(`Mỗi lần sinh từ 1 đến ${MAX_PER_CALL} câu.`);
  const level = Number(b.level);
  if (![1, 2, 3, 4].includes(level)) throw badRequest('Mức độ phải từ 1 đến 4.');
  return { topic, subtopic, notes, counts, level: level as Level };
}

aiRoutes.post('/generate', async (c) => {
  const key = c.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(503, 'Chưa cấu hình khoá Gemini. Chạy: npx wrangler secret put GEMINI_API_KEY', 'AI_NOT_CONFIGURED');
  const req = parseRequest(await readJson(c));

  // Giữ chỗ 1 lượt trước khi gọi (nguyên tử): hết lượt thì không gọi Gemini.
  const limit = dailyLimit(c.env.AI_DAILY_LIMIT);
  const day = vnDate();
  const refund = () => c.env.DB.prepare('UPDATE ai_usage SET calls = MAX(0, calls - 1) WHERE day = ?').bind(day).run();
  const res = await c.env.DB.prepare(
    `INSERT INTO ai_usage (day, calls) VALUES (?1, 1)
     ON CONFLICT(day) DO UPDATE SET calls = calls + 1 WHERE calls < ?2`,
  )
    .bind(day, limit)
    .run();
  if (res.meta.changes === 0) throw rateLimited(`Hôm nay đã dùng hết ${limit} lượt sinh câu hỏi. Ngày mai thầy/cô dùng tiếp nhé.`);

  try {
    const out = await generateQuestions(key, c.env.GEMINI_MODEL || DEFAULT_MODEL, req);
    if (out.questions.length === 0) await refund(); // không nhận được câu nào dùng được: không tính lượt
    return c.json(out);
  } catch (e) {
    // Gemini lỗi thì trả lại lượt đã giữ.
    await refund();
    throw e;
  }
});
