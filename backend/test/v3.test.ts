// v3: tạm dừng khi làm bài, phụ huynh in đề, sửa hạn nộp, gợi ý câu cho "Ra đề nhanh".
import { beforeAll, describe, expect, it } from 'vitest';
import { Client, collectKeys, createEnv, SETUP_TOKEN } from './helpers';
import type { FakeD1 } from './d1';

let d1: FakeD1;
let tutor: Client, hs: Client, hs2: Client, ph: Client, phLa: Client;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ids: Record<string, any> = {};
const login = { password: 'matkhau123' };

const mcq = (n: number) => ({ type: 'mcq', content: `Câu ${n}`, options: ['$1$', '$2$', '$3$', '$4$'], answer: { type: 'mcq', value: 'A' }, solution: `Lời giải ${n}`, topic: 'Đạo hàm', subtopic: '', level: 2, tags: [], figures: {} });

async function assign(extra: Record<string, unknown> = {}): Promise<string> {
  const r = await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs], kind: 'homework', dueAt: null, ...extra });
  expect(r.status).toBe(200);
  return r.json.assignments[0].id;
}
const sql = (q: string, ...p: unknown[]) => d1.asD1().prepare(q).bind(...p).run();
/** Lùi mốc thời gian của lượt làm, thay cho việc chờ thật. */
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const answers = () => ({ answers: { [ids.q[0]]: { type: 'mcq', value: 'A' } } });

beforeAll(async () => {
  const e = createEnv();
  d1 = e.d1;
  [tutor, hs, hs2, ph, phLa] = Array.from({ length: 5 }, () => new Client(e.env, d1)) as [Client, Client, Client, Client, Client];
  await tutor.post('/api/auth/setup', { token: SETUP_TOKEN, username: 'giasu', displayName: 'Gia sư', ...login });
  const user = async (c: Client, b: Record<string, unknown>) => {
    const r = await tutor.post('/api/users', { ...login, ...b });
    expect((await c.post('/api/auth/login', { username: b.username, ...login })).status).toBe(200);
    return r.json.user.id as string;
  };
  ids.hs = await user(hs, { role: 'student', username: 'hocsinha', displayName: 'Học sinh A' });
  ids.hs2 = await user(hs2, { role: 'student', username: 'hocsinhb', displayName: 'Học sinh B' });
  await user(ph, { role: 'parent', username: 'phuhuynha', displayName: 'Phụ huynh A', childIds: [ids.hs] });
  await user(phLa, { role: 'parent', username: 'phuhuynhb', displayName: 'Phụ huynh B', childIds: [ids.hs2] });
  ids.q = (await tutor.post('/api/questions/bulk', { questions: [1, 2, 3, 4].map(mcq) })).json.created.map((x: { id: string }) => x.id);
  ids.exam = (await tutor.post('/api/exams', { title: 'Đề 1', description: '', durationMin: 60, questions: ids.q.slice(0, 2).map((questionId: string) => ({ questionId, points: 1 })) })).json.exam.id;
});

describe('tạm dừng', () => {
  it('giấu đề, dừng đồng hồ, chặn lưu/nộp; làm tiếp thì trả lại câu trả lời', async () => {
    const a = await assign();
    const start = (await hs.post(`/api/assignments/${a}/start`)).json;
    expect(start).toMatchObject({ allowPause: true, pausedAt: null, pausedMs: 0, questionCount: 2 });
    const id = start.attemptId;
    const paused = await hs.post(`/api/attempts/${id}/pause`, answers());
    expect(paused.status).toBe(200);
    expect(paused.json).toMatchObject({ questions: [], answers: {}, answeredCount: 1, questionCount: 2, pauseCount: 1 });
    expect(paused.json.pausedAt).toBeTruthy();
    // Tải lại trang hay mở máy khác cũng không thấy đề
    expect((await hs.post(`/api/assignments/${a}/start`)).json.questions).toEqual([]);
    expect((await hs.get('/api/assignments')).json.assignments.find((x: { id: string }) => x.id === a).paused).toBe(true);
    for (const r of [await hs.put(`/api/attempts/${id}/answers`, answers()), await hs.post(`/api/attempts/${id}/submit`, answers())]) {
      expect(r.status).toBe(409);
      expect(r.json.code).toBe('PAUSED');
    }
    // Bấm tạm dừng lần nữa không tính thêm
    expect((await hs.post(`/api/attempts/${id}/pause`, answers())).json.pauseCount).toBe(1);

    // Bắt đầu 100 phút trước, tạm dừng 50 phút trước: đã làm 50/60 phút, vẫn còn giờ
    await sql('UPDATE attempts SET started_at = ?, paused_at = ? WHERE id = ?', minutesAgo(100), minutesAgo(50), id);
    const back = (await hs.post(`/api/attempts/${id}/resume`)).json;
    expect(back.questions).toHaveLength(2);
    expect(back.answers[ids.q[0]]).toEqual({ type: 'mcq', value: 'A' });
    expect(back.pausedAt).toBeNull();
    expect(Math.round(back.pausedMs / 60_000)).toBe(50);
    expect((await hs.post(`/api/attempts/${id}/resume`)).json.pausedMs).toBe(back.pausedMs);
    expect((await hs.put(`/api/attempts/${id}/answers`, answers())).status).toBe(200);

    const done = (await hs.post(`/api/attempts/${id}/submit`, answers())).json;
    expect(done).toMatchObject({ pauseCount: 1 });
    expect(Math.round(done.durationSec / 60)).toBe(50);
    expect(Math.round(done.pausedSec / 60)).toBe(50);
    expect((await hs.post(`/api/attempts/${id}/pause`, answers())).status).toBe(409);
  });

  it('hết giờ thì không tạm dừng được; gia sư tắt thì bị từ chối; người khác không đụng được', async () => {
    const a = await assign();
    const id = (await hs.post(`/api/assignments/${a}/start`)).json.attemptId;
    expect((await hs2.post(`/api/attempts/${id}/pause`, answers())).status).toBe(403);
    expect((await hs2.post(`/api/attempts/${id}/resume`)).status).toBe(403);
    expect((await ph.post(`/api/attempts/${id}/pause`, answers())).status).toBe(403);
    await sql('UPDATE attempts SET started_at = ? WHERE id = ?', minutesAgo(61), id);
    const late = await hs.post(`/api/attempts/${id}/pause`, answers());
    expect([late.status, late.json.code]).toEqual([409, 'TIME_UP']);

    const b = await assign({ allowPause: false });
    const s = (await hs.post(`/api/assignments/${b}/start`)).json;
    expect(s.allowPause).toBe(false);
    expect((await hs.post(`/api/attempts/${s.attemptId}/pause`, answers())).status).toBe(403);
    expect((await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs], kind: 'homework', dueAt: null, allowPause: 'x' })).status).toBe(400);
  });
});

describe('in đề', () => {
  it('phụ huynh in được bài của con, chưa nộp thì không có đáp án; người ngoài và học sinh bị chặn', async () => {
    const a = await assign();
    const before = await ph.get(`/api/assignments/${a}/print`);
    expect(before.json.questions[0].workLines).toBeGreaterThan(0); // ô làm bài tính sẵn, không kèm lời giải
    expect(before.status).toBe(200);
    expect(before.json).toMatchObject({ examTitle: 'Đề 1', studentName: 'Học sinh A', hasAnswers: false });
    expect(before.json.questions).toHaveLength(2);
    const keys = collectKeys(before.json);
    expect(keys.has('answer') || keys.has('solution')).toBe(false);
    expect((await tutor.get(`/api/assignments/${a}/print`)).json.questions[0].answer.value).toBe('A');
    expect((await phLa.get(`/api/assignments/${a}/print`)).status).toBe(403);
    expect((await hs.get(`/api/assignments/${a}/print`)).status).toBe(403);

    const id = (await hs.post(`/api/assignments/${a}/start`)).json.attemptId;
    expect((await ph.get(`/api/assignments/${a}/print`)).json.hasAnswers).toBe(false);
    await hs.post(`/api/attempts/${id}/submit`, answers());
    const after = (await ph.get(`/api/assignments/${a}/print`)).json;
    expect(after.hasAnswers).toBe(true);
    expect(after.questions[0]).toMatchObject({ answer: { type: 'mcq', value: 'A' }, solution: 'Lời giải 1' });
  });
});

describe('sửa bài đã giao', () => {
  it('gia hạn, bật/tắt tạm dừng; đã nộp thì không đổi được', async () => {
    const a = await assign({ dueAt: minutesAgo(10) });
    const due = new Date(Date.now() + 86_400_000).toISOString();
    const r = await tutor.patch(`/api/assignments/${a}`, { dueAt: due, allowPause: false });
    expect(r.json.assignment).toMatchObject({ dueAt: due, allowPause: false, status: 'pending' });
    expect((await tutor.patch(`/api/assignments/${a}`, { dueAt: null })).json.assignment.dueAt).toBeNull();
    expect((await tutor.patch(`/api/assignments/${a}`, { dueAt: 'hôm qua' })).status).toBe(400);
    expect((await tutor.patch(`/api/assignments/${a}`, {})).status).toBe(400);
    expect((await tutor.patch('/api/assignments/khong-co', { dueAt: null })).status).toBe(404);
    expect((await hs.patch(`/api/assignments/${a}`, { dueAt: null })).status).toBe(403);
    const id = (await hs.post(`/api/assignments/${a}/start`)).json.attemptId;
    await hs.post(`/api/attempts/${id}/submit`, answers());
    expect((await tutor.patch(`/api/assignments/${a}`, { dueAt: due })).status).toBe(409);
  });
});

describe('gợi ý câu', () => {
  it('không tạo đề, ưu tiên câu chưa giao cho mọi học sinh được chọn, loại câu trong exclude', async () => {
    const exams = (await tutor.get('/api/exams')).json.exams.length;
    const body = { topic: 'Đạo hàm', counts: { mcq: 2, tf: 0, short: 0 }, studentIds: [ids.hs, ids.hs2] };
    const r = (await tutor.post('/api/exams/suggest', body)).json;
    // Câu 1, 2 đã giao cho học sinh A
    expect(r.questions.map((q: { id: string }) => q.id).sort()).toEqual([ids.q[2], ids.q[3]].sort());
    expect(r.reusedIds).toEqual([]);
    const swap = (await tutor.post('/api/exams/suggest', { ...body, counts: { mcq: 4, tf: 0, short: 0 }, exclude: ids.q.slice(1) })).json;
    expect(swap.questions.map((q: { id: string }) => q.id)).toEqual([ids.q[0]]);
    expect(swap.reusedIds).toEqual([ids.q[0]]);
    expect(swap.shortage.mcq).toBe(3);
    expect((await tutor.post('/api/exams/suggest', { ...body, exclude: ids.q })).status).toBe(400);
    expect((await hs.post('/api/exams/suggest', body)).status).toBe(403);
    expect((await tutor.get('/api/exams')).json.exams.length).toBe(exams);
  });

  it('không vượt giới hạn truy vấn của Workers', () => expect(Client.maxQueries).toBeLessThanOrEqual(50));
});

describe('danh sách bài đã giao', () => {
  it('lọc theo đề, học sinh khác không xem được', async () => {
    const other = (await tutor.post('/api/exams', { title: 'Đề lọc', description: '', durationMin: null, questions: [{ questionId: ids.q[3], points: 1 }] })).json.exam.id;
    expect((await tutor.get(`/api/assignments?examId=${other}`)).json.assignments).toEqual([]);
    const a = await assign({ examId: other });
    expect((await tutor.get(`/api/assignments?examId=${other}`)).json.assignments.map((x: { id: string }) => x.id)).toEqual([a]);
    expect((await hs2.get(`/api/assignments?examId=${other}`)).json.assignments).toEqual([]);
  });

  it('không cắt mất bài khi có hơn 200 bài', async () => {
    const before = (await tutor.get('/api/assignments')).json.assignments.length;
    for (let i = 0; i < 5; i++) await d1.asD1().batch(Array.from({ length: 45 }, (_, j) => d1.asD1().prepare("INSERT INTO assignments (id, exam_id, student_id, kind, assigned_at) VALUES (?, ?, ?, 'homework', ?)").bind(`nhieu-${i}-${j}`, ids.exam, ids.hs, minutesAgo(i))));
    expect((await tutor.get('/api/assignments')).json.assignments).toHaveLength(before + 225);
  });
});
