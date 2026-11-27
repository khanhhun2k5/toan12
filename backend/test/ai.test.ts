// Trợ lý AI sinh câu hỏi: fetch tới Gemini được giả lập, không gọi mạng thật.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Client, createEnv, SETUP_TOKEN } from './helpers';
import { toQuestionInput } from '../src/services/gemini';

const reqBase = { topic: 'Mặt cầu', subtopic: 'Viết phương trình mặt cầu', level: 2, counts: { mcq: 1, tf: 1, short: 1 }, notes: '' };

function geminiReply(questions: unknown[]) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ questions }) }] } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

const good = [
  { type: 'mcq', content: 'Tâm của mặt cầu $(x-1)^2+y^2+z^2=4$ là', options: ['A. $(1;0;0)$', '$(-1;0;0)$', '$(0;1;0)$', '$(0;0;1)$'], answer_mcq: 'a', answer_tf: null, answer_short: null, solution: 'Tâm $I(1;0;0)$.', level: 1 },
  { type: 'tf', content: 'Cho mặt cầu $x^2+y^2+z^2=9$.', options: ['Bán kính bằng 3.', 'Tâm là gốc toạ độ.', 'Điểm $(3;0;0)$ nằm ngoài.', 'Diện tích bằng $36\\pi$.'], answer_mcq: null, answer_tf: [true, true, false, true], answer_short: null, solution: '...', level: 2 },
  { type: 'short', content: 'Bán kính mặt cầu $x^2+y^2+z^2=6{,}25$ bằng?', options: [], answer_mcq: null, answer_tf: null, answer_short: '2.5', solution: '$R=2{,}5$.', level: 2 },
  { type: 'short', content: 'Câu hỏng', options: [], answer_mcq: null, answer_tf: null, answer_short: '123456', solution: '', level: 2 }, // quá 4 ký tự → bỏ
];

describe('AI sinh câu hỏi', () => {
  let tutor: Client;
  let env: ReturnType<typeof createEnv>['env'];
  let d1: ReturnType<typeof createEnv>['d1'];

  beforeAll(async () => {
    ({ env, d1 } = createEnv({ GEMINI_API_KEY: 'test-key', AI_DAILY_LIMIT: '2' }));
    tutor = new Client(env, d1);
    expect((await tutor.post('/api/auth/setup', { token: SETUP_TOKEN, username: 'giasu', password: 'matkhau123', displayName: 'Gia sư' })).status).toBe(200);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('chuẩn hoá đáp án, bỏ tiền tố "A.", gắn chủ đề/dạng/thẻ AI, bỏ câu hỏng', async () => {
    const fetchMock = vi.fn(async () => geminiReply(good));
    vi.stubGlobal('fetch', fetchMock);
    const r = await tutor.post('/api/ai/generate', reqBase);
    expect(r.status).toBe(200);
    expect(r.json.questions).toHaveLength(3);
    expect(r.json.dropped).toBe(1);
    const [mcq, tf, short] = r.json.questions;
    expect(mcq).toMatchObject({ type: 'mcq', answer: { type: 'mcq', value: 'A' }, topic: 'Mặt cầu', subtopic: 'Viết phương trình mặt cầu', tags: ['AI'], level: 1 });
    expect(mcq.options[0]).toBe('$(1;0;0)$');
    expect(tf.answer).toEqual({ type: 'tf', value: [true, true, false, true] });
    expect(short.answer).toEqual({ type: 'short', value: '2,5' });
    // Khoá gửi qua header, không nằm trong URL
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain('test-key');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
    expect(url).toContain('gemini-3.8-flash:generateContent');
  });

  it('kiểm tra đầu vào; Gemini 429 trả lại lượt; hết trần/ngày → 429 không gọi Gemini', async () => {
    expect((await tutor.post('/api/ai/generate', { ...reqBase, topic: '' })).status).toBe(400);
    expect((await tutor.post('/api/ai/generate', { ...reqBase, counts: { mcq: 21 } })).status).toBe(400);
    expect((await tutor.post('/api/ai/generate', { ...reqBase, counts: { mcq: 0 } })).status).toBe(400);

    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{"status":"RESOURCE_EXHAUSTED"}}', { status: 429 })));
    const q = await tutor.post('/api/ai/generate', reqBase);
    expect(q.status).toBe(429);
    expect(q.json.code).toBe('AI_QUOTA');
    expect((await tutor.get('/api/ai/status')).json).toMatchObject({ configured: true, used: 1, limit: 2 }); // lượt 429 đã được trả

    const fetchMock = vi.fn(async () => geminiReply(good));
    vi.stubGlobal('fetch', fetchMock);
    expect((await tutor.post('/api/ai/generate', reqBase)).status).toBe(200); // lượt 2/2
    const over = await tutor.post('/api/ai/generate', reqBase);
    expect(over.status).toBe(429);
    expect(over.json.code).toBe('RATE_LIMITED');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('chưa cấu hình khoá → 503; người không phải gia sư → 401/403', async () => {
    const e2 = createEnv();
    const t2 = new Client(e2.env, e2.d1);
    await t2.post('/api/auth/setup', { token: SETUP_TOKEN, username: 'giasu', password: 'matkhau123', displayName: 'Gia sư' });
    expect((await t2.post('/api/ai/generate', reqBase)).status).toBe(503);
    expect((await t2.get('/api/ai/status')).json.configured).toBe(false);
    expect((await new Client(env, d1).post('/api/ai/generate', reqBase)).status).toBe(401);
  });

  it('toQuestionInput: dạng lạ hoặc thiếu phương án → null', () => {
    expect(toQuestionInput({ type: 'essay', content: 'x' }, { ...reqBase, level: 2 })).toBeNull();
    expect(toQuestionInput({ type: 'mcq', content: 'x', options: ['1', '2'], answer_mcq: 'A' }, { ...reqBase, level: 2 })).toBeNull();
  });
});
