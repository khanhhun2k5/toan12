// Xoá học sinh / phụ huynh: quyền, dữ liệu xoá theo, dữ liệu của người khác còn nguyên.
import { beforeAll, expect, it } from 'vitest';
import { Client, createEnv, SETUP_TOKEN } from './helpers';
import type { FakeD1 } from './d1';

let d1: FakeD1;
let tutor: Client, a: Client, b: Client, ph: Client;
const ids: Record<string, string> = {};
const login = { password: 'matkhau123' };
const TABLES = ['assignments', 'attempts', 'sessions', 'payments', 'praises', 'parent_student'];
const count = (t: string, sid: string) => Number(d1.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE student_id = ?`).all(sid)[0]!.n);

beforeAll(async () => {
  const e = createEnv();
  d1 = e.d1;
  [tutor, a, b, ph] = Array.from({ length: 4 }, () => new Client(e.env, d1)) as [Client, Client, Client, Client];
  ids.tutor = (await tutor.post('/api/auth/setup', { token: SETUP_TOKEN, username: 'giasu', displayName: 'Gia sư', ...login })).json.user.id;
  const user = async (c: Client, body: Record<string, unknown>) => {
    const r = await tutor.post('/api/users', { ...login, ...body });
    await c.post('/api/auth/login', { username: body.username, ...login });
    return r.json.user.id as string;
  };
  ids.a = await user(a, { role: 'student', username: 'hocsinha', displayName: 'Học sinh A' });
  ids.b = await user(b, { role: 'student', username: 'hocsinhb', displayName: 'Học sinh B' });
  ids.ph = await user(ph, { role: 'parent', username: 'phuhuynh', displayName: 'Phụ huynh', childIds: [ids.a, ids.b] });
  const q = (await tutor.post('/api/questions', { type: 'mcq', content: 'Câu 1', options: ['$1$', '$2$', '$3$', '$4$'], answer: { type: 'mcq', value: 'A' }, solution: '', topic: 'Đạo hàm', subtopic: '', level: 1, tags: [], figures: {} })).json.question.id;
  ids.exam = (await tutor.post('/api/exams', { title: 'Đề', description: '', durationMin: null, questions: [{ questionId: q, points: 1 }] })).json.exam.id;
  const as = (await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.a, ids.b], kind: 'homework', dueAt: null })).json.assignments as { id: string; studentId: string }[];
  for (const [c, sid] of [[a, ids.a], [b, ids.b]] as [Client, string][]) {
    const { attemptId } = (await c.post(`/api/assignments/${as.find((x) => x.studentId === sid)!.id}/start`)).json;
    await c.post(`/api/attempts/${attemptId}/events`, { events: [{ id: 'sukien01', kind: 'copy', at: new Date().toISOString(), awayMs: null }] });
    await c.post(`/api/attempts/${attemptId}/submit`, { answers: { [q]: { type: 'mcq', value: 'A' } } });
    const s = (await tutor.post('/api/sessions', { studentId: sid, date: '2026-12-07', startTime: '17:30', durationMin: 90, topic: 'Đạo hàm', content: '', tutorNote: '', rating: 4, status: 'done' })).json.session.id;
    expect((await tutor.post(`/api/sessions/${s}/sheets`, { examIds: [ids.exam] })).status).toBe(200);
    expect((await tutor.put('/api/salary/payments', { studentId: sid, month: '2026-12', paid: true })).status).toBe(200);
    expect((await tutor.post('/api/praises', { studentId: sid, message: 'Tốt', sticker: 'star' })).status).toBe(200);
  }
  for (const t of TABLES) expect([t, count(t, ids.a!)]).toEqual([t, 1]);
});

it('chỉ gia sư xoá được, không xoá được gia sư, thiếu CSRF thì chặn', async () => {
  for (const c of [a, ph]) {
    expect((await c.del(`/api/users/${ids.b}`)).status).toBe(403);
    expect((await c.get(`/api/users/${ids.b}/usage`)).status).toBe(403);
  }
  expect((await tutor.call('DELETE', `/api/users/${ids.a}`, undefined, { csrf: false })).status).toBe(403);
  expect((await tutor.del(`/api/users/${ids.tutor}`)).status).toBe(403);
  expect((await tutor.del('/api/users/khongco')).status).toBe(404);
});

it('xoá học sinh: mất hết dữ liệu của em, bị đăng xuất, em khác còn nguyên', async () => {
  expect((await tutor.get(`/api/users/${ids.a}/usage`)).json.usage).toEqual({ assignments: 1, submitted: 1, sessions: 1, praises: 1 });
  expect((await tutor.del(`/api/users/${ids.a}`)).json).toEqual({ ok: true });
  for (const t of TABLES) expect([t, count(t, ids.a!), count(t, ids.b!)]).toEqual([t, 0, 1]);
  for (const t of ['attempt_events', 'session_sheets']) expect(Number(d1.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t}`).all()[0]!.n)).toBe(1);
  expect((await a.get('/api/auth/me')).status).toBe(401);
  expect((await tutor.get(`/api/exams/${ids.exam}`)).status).toBe(200);
  expect((await tutor.get('/api/salary?month=2026-12')).status).toBe(200);
  expect((await tutor.get('/api/stats/overview')).status).toBe(200);
  expect((await ph.get('/api/parent/children')).json.children).toHaveLength(1);
  expect((await tutor.del(`/api/users/${ids.a}`)).status).toBe(404);
  // Tên đăng nhập dùng lại được
  expect((await tutor.post('/api/users', { role: 'student', username: 'hocsinha', displayName: 'Em mới', ...login })).status).toBe(200);
});

it('xoá phụ huynh: con vẫn còn đủ dữ liệu', async () => {
  expect((await tutor.del(`/api/users/${ids.ph}`)).status).toBe(200);
  expect((await ph.get('/api/auth/me')).status).toBe(401);
  expect(count('parent_student', ids.b!)).toBe(0);
  expect(count('attempts', ids.b!)).toBe(1);
});
