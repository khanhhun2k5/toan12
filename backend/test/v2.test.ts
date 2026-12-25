// v2: dạng bài + câu đã dùng, phiếu buổi học, tạo phiếu nhanh, báo cáo học phí, chống dò mật khẩu theo IP.
import { beforeAll, describe, expect, it } from 'vitest';
import { vnDate, vnMonth } from '@toan12/shared';
import { Client, createEnv, SETUP_TOKEN } from './helpers';
import { normalizeIp } from '../src/lib/ipLimit';
import type { Bindings } from '../src/env';
import type { FakeD1 } from './d1';

let env: Bindings;
let d1: FakeD1;
let tutor: Client, hs: Client, hs2: Client;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ids: Record<string, any> = {};
const month = vnMonth();
const today = vnDate();

const q = (type: 'mcq' | 'short', subtopic: string, n: number) => ({
  type,
  content: `Câu ${subtopic} số ${n}: tính $${n}+1$.`,
  options: type === 'mcq' ? ['$1$', '$2$', '$3$', '$4$'] : [],
  answer: type === 'mcq' ? { type, value: 'A' } : { type, value: String(n + 1) },
  solution: '',
  topic: 'Mặt cầu',
  subtopic,
  level: 2,
  tags: [],
  figures: {},
});

beforeAll(async () => {
  ({ env, d1 } = createEnv());
  tutor = new Client(env, d1);
  hs = new Client(env, d1);
  hs2 = new Client(env, d1);
  await tutor.post('/api/auth/setup', { token: SETUP_TOKEN, username: 'giasu', password: 'matkhau123', displayName: 'Gia sư' });
  for (const [c, u] of [[hs, 'hocsinha'], [hs2, 'hocsinhb']] as const) {
    const r = await tutor.post('/api/users', { role: 'student', username: u, password: 'matkhau123', displayName: u === 'hocsinha' ? 'Học sinh A' : 'Học sinh B' });
    ids[u] = r.json.user.id;
    expect((await c.post('/api/auth/login', { username: u, password: 'matkhau123' })).status).toBe(200);
  }
  const bulk = await tutor.post('/api/questions/bulk', {
    questions: [q('mcq', 'Tìm tâm', 1), q('mcq', 'Tìm tâm', 2), q('mcq', 'Tìm tâm', 3), q('short', 'Tính bán kính', 4), q('short', 'Tính bán kính', 5), { ...q('mcq', '', 6) }],
  });
  ids.q = bulk.json.created.map((x: { id: string }) => x.id);
});

describe('dạng bài + câu đã dùng trong đề', () => {
  it('topics có dạng bài; lọc subtopic (kể cả chưa phân dạng ~); usedIn/usage/notDoneBy', async () => {
    const t = (await tutor.get('/api/questions/topics')).json.topics;
    expect(t).toEqual([{ topic: 'Mặt cầu', count: 6, subtopics: [{ subtopic: 'Tìm tâm', count: 3 }, { subtopic: 'Tính bán kính', count: 2 }] }]);
    expect((await tutor.get('/api/questions?subtopic=' + encodeURIComponent('Tìm tâm'))).json.total).toBe(3);
    expect((await tutor.get('/api/questions?subtopic=~')).json.total).toBe(1);
    // Tìm kiếm khớp cả dạng bài (không dấu)
    expect((await tutor.get('/api/questions?q=ban%20kinh')).json.total).toBeGreaterThanOrEqual(2);

    const ex = await tutor.post('/api/exams', { title: 'Đề A', description: '', durationMin: null, questions: [{ questionId: ids.q[0], points: 1 }] });
    ids.examA = ex.json.exam.id;
    const list = (await tutor.get('/api/questions?pageSize=50')).json.items;
    expect(list.find((x: { id: string }) => x.id === ids.q[0]).usedIn).toEqual([{ examId: ids.examA, title: 'Đề A' }]);
    expect(list.find((x: { id: string }) => x.id === ids.q[1]).usedIn).toEqual([]);
    expect((await tutor.get('/api/questions?usage=used')).json.total).toBe(1);
    expect((await tutor.get('/api/questions?usage=unused')).json.total).toBe(5);
    expect((await tutor.get('/api/questions?usage=xyz')).status).toBe(400);

    // Giao đề A cho HS A → câu 0 không còn trong "HS A chưa được giao", vẫn còn với HS B
    await tutor.post('/api/assignments', { examId: ids.examA, studentIds: [ids.hocsinha], kind: 'homework', dueAt: null });
    const notA = (await tutor.get(`/api/questions?notDoneBy=${ids.hocsinha}&pageSize=50`)).json.items.map((x: { id: string }) => x.id);
    expect(notA).not.toContain(ids.q[0]);
    expect((await tutor.get(`/api/questions?notDoneBy=${ids.hocsinhb}`)).json.total).toBe(6);
    // Xoá đề → không còn tính là đã dùng
    await tutor.del(`/api/exams/${ids.examA}`);
    expect((await tutor.get('/api/questions?usage=used')).json.total).toBe(0);
  });
});

describe('tạo phiếu nhanh + phiếu buổi học', () => {
  it('auto: chọn đúng chủ đề/dạng, ưu tiên câu HS chưa được giao, báo thiếu', async () => {
    const r = await tutor.post('/api/exams/auto', { title: 'Phiếu tìm tâm', topic: 'Mặt cầu', subtopic: 'Tìm tâm', counts: { mcq: 2, short: 1 }, studentId: ids.hocsinha });
    expect(r.status).toBe(200);
    const qids = r.json.exam.questions.map((x: { questionId: string }) => x.questionId);
    expect(qids).toHaveLength(2); // dạng "Tìm tâm" không có câu trả lời ngắn
    expect(qids).not.toContain(ids.q[0]); // câu HS A đã được giao xếp sau
    expect(r.json.shortage).toEqual({ mcq: 0, short: 1 });
    expect(r.json.reused).toBe(0);
    expect(r.json.exam.questions[0].points).toBe(0.25);
    ids.sheet = r.json.exam.id;

    expect((await tutor.post('/api/exams/auto', { title: 'x', topic: 'Không có', counts: { mcq: 1 } })).status).toBe(400);
    expect((await tutor.post('/api/exams/auto', { title: 'x', topic: 'Mặt cầu', counts: { mcq: 0 } })).status).toBe(400);
    expect((await hs.post('/api/exams/auto', { title: 'x', topic: 'Mặt cầu', counts: { mcq: 1 } })).status).toBe(403);
  });

  it('thêm/gỡ nhiều phiếu của buổi, kèm hạn nộp; HS xem buổi của mình, không gắn được', async () => {
    const s = await tutor.post('/api/sessions', { studentId: ids.hocsinha, date: today, startTime: '18:00', durationMin: 90, topic: 'Mặt cầu', content: 'Tìm tâm, bán kính', tutorNote: 'Tiến bộ', rating: 4, status: 'done' });
    ids.session = s.json.session.id;
    expect(s.json.session.sheets).toEqual([]);
    const url = `/api/sessions/${ids.session}/sheets`;
    const extra = (await tutor.post('/api/exams', { title: 'Phiếu thêm', description: '', durationMin: null, questions: [{ questionId: ids.q[2], points: 1 }] })).json.exam.id;
    const add = await tutor.post(url, { examIds: [ids.sheet, extra, ids.sheet] });
    expect(add.status).toBe(200);
    expect(add.json.session.sheets).toEqual([
      { examId: ids.sheet, title: 'Phiếu tìm tâm', assignment: null },
      { examId: extra, title: 'Phiếu thêm', assignment: null },
    ]);
    expect((await tutor.post(url, { examIds: [extra] })).json.session.sheets).toHaveLength(2); // thêm lại không trùng

    // Hạn nộp hiện theo lần giao cho đúng học sinh của buổi, không lẫn em khác
    const dueAt = new Date(Date.now() + 86_400_000).toISOString();
    await tutor.post('/api/assignments', { examId: extra, studentIds: [ids.hocsinhb], kind: 'homework', dueAt: null });
    expect((await tutor.get(`/api/sessions/${ids.session}`)).json.session.sheets[1].assignment).toBeNull();
    await tutor.post('/api/assignments', { examId: extra, studentIds: [ids.hocsinha], kind: 'homework', dueAt });
    const listed = (await tutor.get(`/api/sessions?month=${month}`)).json.sessions[0];
    expect(listed.sheets[1].assignment).toMatchObject({ dueAt, status: 'pending', score10: null });

    expect((await tutor.post(url, { examIds: ['khongco'] })).status).toBe(400);
    expect((await tutor.post(url, { examIds: [] })).status).toBe(400);
    expect((await tutor.post('/api/sessions/khongco/sheets', { examIds: [extra] })).status).toBe(404);
    expect((await hs.post(url, { examIds: [extra] })).status).toBe(403);
    expect((await hs.del(`${url}/${extra}`)).status).toBe(403);
    expect((await hs.get(`/api/sessions/${ids.session}`)).json.session.sheets).toHaveLength(2);
    expect((await hs2.get(`/api/sessions/${ids.session}`)).status).toBe(403);
    expect((await tutor.del(`${url}/${extra}`)).json.session.sheets.map((x: { examId: string }) => x.examId)).toEqual([ids.sheet]);
    expect((await tutor.del(`${url}/${extra}`)).status).toBe(404);
  });

  it('tạo đề kèm sheet: gắn vào buổi trong cùng transaction; buổi không tồn tại thì không tạo đề', async () => {
    const before = (await tutor.get('/api/exams')).json.exams.length;
    const bad = await tutor.post('/api/exams', { title: 'Phiếu lỗi', description: '', durationMin: null, questions: [{ questionId: ids.q[1], points: 1 }], sheet: { sessionId: 'khongco' } });
    expect(bad.status).toBe(400);
    expect((await tutor.post('/api/exams', { title: 'x', description: '', durationMin: null, questions: [{ questionId: ids.q[1], points: 1 }], sheet: { sessionId: 5 } })).status).toBe(400);
    expect((await tutor.get('/api/exams')).json.exams.length).toBe(before); // không có đề mồ côi
    const ok = await tutor.post('/api/exams', { title: 'Phiếu lớp mới', description: '', durationMin: null, questions: [{ questionId: ids.q[1], points: 1 }], sheet: { sessionId: ids.session } });
    expect(ok.status).toBe(200);
    const auto = await tutor.post('/api/exams/auto', { title: 'Phiếu nhà', topic: 'Mặt cầu', counts: { short: 1 }, sheet: { sessionId: ids.session } });
    expect((await tutor.get(`/api/sessions/${ids.session}`)).json.session.sheets.map((x: { examId: string }) => x.examId)).toEqual([ids.sheet, ok.json.exam.id, auto.json.exam.id]);
  });
});

describe('báo cáo học phí', () => {
  it('buổi, phiếu + kết quả, bài trong tháng, tổng tiền, thông tin nhận tiền; chỉ gia sư', async () => {
    expect((await tutor.put('/api/settings', { paymentInfo: 'Ngân hàng X, STK 0123456789' })).json).toMatchObject({ paymentInfo: 'Ngân hàng X, STK 0123456789', feePerSession: 200000 });
    expect((await tutor.put('/api/settings', { paymentInfo: 'x'.repeat(501) })).status).toBe(400);
    expect((await tutor.put('/api/settings', {})).status).toBe(400);
    // Lịch dạy cố định: mặc định Thứ hai, Thứ năm; đổi được, sai thì từ chối
    expect((await tutor.get('/api/settings')).json.teachingDays).toEqual([{ day: 1, time: null }, { day: 4, time: null }]);
    expect((await tutor.put('/api/settings', { teachingDays: [{ day: 9, time: null }] })).status).toBe(400);
    expect((await tutor.put('/api/settings', { teachingDays: [{ day: 6, time: '08:00' }, { day: 2, time: '19:30' }] })).json.teachingDays).toEqual([{ day: 2, time: '19:30' }, { day: 6, time: '08:00' }]);
    expect((await tutor.get('/api/settings')).json.teachingDays).toHaveLength(2);

    // HS A làm phiếu bài tập được giao online
    const asg = (await tutor.post('/api/assignments', { examId: ids.sheet, studentIds: [ids.hocsinha], kind: 'homework', dueAt: null })).json.assignments[0];
    const st = await hs.post(`/api/assignments/${asg.id}/start`);
    await hs.post(`/api/attempts/${st.json.attemptId}/submit`, { answers: Object.fromEntries(st.json.questions.map((x: { id: string }) => [x.id, { type: 'mcq', value: 'A' }])) });

    const r = await tutor.get(`/api/salary/report?studentId=${ids.hocsinha}&month=${month}`);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ month, student: { id: ids.hocsinha, name: 'Học sinh A' }, sessionsDone: 1, totalAmount: 200000, paid: false, paymentInfo: 'Ngân hàng X, STK 0123456789' });
    expect(r.json.sessions).toHaveLength(1);
    expect(r.json.sessions[0]).toMatchObject({ topic: 'Mặt cầu', fee: 200000, tutorNote: 'Tiến bộ' });
    const hw = r.json.sessions[0].sheets.find((x: { title: string }) => x.title === 'Phiếu tìm tâm');
    expect(hw.assignment).toMatchObject({ status: 'submitted', score10: 10 });
    expect(r.json.assignments.map((a: { examTitle: string }) => a.examTitle)).toContain('Phiếu tìm tâm');
    expect(r.json.averageScore).not.toBeNull();

    expect((await tutor.get(`/api/salary/report?studentId=khongco&month=${month}`)).status).toBe(404);
    expect((await tutor.get(`/api/salary/report?month=${month}`)).status).toBe(400);
    expect((await hs.get(`/api/salary/report?studentId=${ids.hocsinha}&month=${month}`)).status).toBe(403);
  });
});

describe('mã QR nhận tiền', () => {
  it('tải lên, vào báo cáo, gỡ; từ chối SVG và người không phải gia sư', async () => {
    const url = '/api/settings/payment-qr';
    const image = 'data:image/png;base64,iVBORw0KGgo=';
    expect((await tutor.get(url)).json).toEqual({ image: null });
    expect((await tutor.put(url, { image })).json).toEqual({ image });
    const report = `/api/salary/report?studentId=${ids.hocsinha}&month=${month}`;
    expect((await tutor.get(report)).json.paymentQr).toBe(image);
    for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://example.com/qr.png', 'data:image/png;base64,' + 'A'.repeat(700_000), 5, undefined]) expect((await tutor.put(url, { image: bad })).status).toBe(400);
    expect((await hs.get(url)).status).toBe(403);
    expect((await hs.put(url, { image })).status).toBe(403);
    expect((await tutor.put(url, { image: null })).json).toEqual({ image: null });
    expect((await tutor.get(report)).json.paymentQr).toBeNull();
  });
});

describe('câu hỏi theo đề', () => {
  it('đúng thứ tự trong đề, ghép được với bộ lọc khác', async () => {
    const order = [ids.q[4], ids.q[0], ids.q[2]];
    const id = (await tutor.post('/api/exams', { title: 'Đề nguồn', description: '', durationMin: null, questions: order.map((questionId) => ({ questionId, points: 1 })) })).json.exam.id;
    const all = (await tutor.get(`/api/questions?examId=${id}`)).json;
    expect(all.total).toBe(3);
    expect(all.items.map((x: { id: string; position: number }) => [x.position, x.id])).toEqual(order.map((x, i) => [i + 1, x]));
    const mcq = (await tutor.get(`/api/questions?examId=${id}&type=mcq&q=tim%20tam`)).json;
    expect(mcq.items.map((x: { position: number }) => x.position)).toEqual([2, 3]);
    expect((await tutor.get('/api/questions?examId=khongco')).json.total).toBe(0);
    expect((await tutor.get('/api/questions')).json.items[0]).not.toHaveProperty('position');
  });
});

describe('chống dò mật khẩu', () => {
  it('gõ sai từ IP lạ không khoá chủ tài khoản ở IP khác; mỗi IP tối đa 30 lần sai', async () => {
    const anon = new Client(env, d1);
    const bad = (ip: string) => anon.call('POST', '/api/auth/login', { username: 'giasu', password: 'sai' }, { headers: { 'CF-Connecting-IP': ip } });
    for (let i = 0; i < 4; i++) expect((await bad('1.1.1.1')).status).toBe(401);
    expect((await bad('1.1.1.1')).status).toBe(429); // lần 5: khoá cặp (giasu, 1.1.1.1)
    expect((await bad('1.1.1.1')).status).toBe(429);
    // Gia sư ở IP khác vẫn đăng nhập được
    const own = new Client(env, d1);
    expect((await own.call('POST', '/api/auth/login', { username: 'giasu', password: 'matkhau123' }, { headers: { 'CF-Connecting-IP': '2.2.2.2' } })).status).toBe(200);

    // Một IP dò nhiều tài khoản: sau 30 lần sai thì bị chặn kể cả tài khoản khác
    const spray = (u: string) => anon.call('POST', '/api/auth/login', { username: u, password: 'sai' }, { headers: { 'CF-Connecting-IP': '3.3.3.3' } });
    for (let i = 0; i < 30; i++) await spray(`user${i}`);
    const blocked = await spray('hocsinha');
    expect(blocked.status).toBe(429);
    expect(blocked.json.error).toContain('mạng này');
    // Hết cửa sổ 15 phút thì mở lại
    await d1.prepare('UPDATE login_ip_attempts SET window_start = ? WHERE ip = ?').bind(new Date(Date.now() - 16 * 60_000).toISOString(), 'ip:3.3.3.3').run();
    expect((await spray('hocsinha')).status).toBe(401);
  });

  it('IPv6 gộp theo dải /64: đổi địa chỉ trong cùng dải không thoát được khoá', async () => {
    const anon = new Client(env, d1);
    const v6 = (suffix: string) => anon.call('POST', '/api/auth/login', { username: 'hocsinhb', password: 'sai' }, { headers: { 'CF-Connecting-IP': `2001:db8:abcd:12::${suffix}` } });
    for (let i = 1; i <= 4; i++) expect((await v6(i.toString(16))).status).toBe(401);
    expect((await v6('ff')).status).toBe(429); // lần 5 từ địa chỉ khác nhưng cùng /64
    expect(normalizeIp('2001:0db8:abcd:0012:1:2:3:4')).toBe('2001:db8:abcd:12::/64');
    expect(normalizeIp('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(normalizeIp('203.0.113.5')).toBe('203.0.113.5');
    expect(normalizeIp('::ffff:203.0.113.5')).toBe('203.0.113.5');
  });

  it('trần mềm theo tài khoản: dò phân tán nhiều IP quá 50 lần sai/15 phút bị chặn', async () => {
    const anon = new Client(env, d1);
    for (let i = 0; i < 50; i++) {
      await anon.call('POST', '/api/auth/login', { username: 'hocsinhb', password: 'sai' }, { headers: { 'CF-Connecting-IP': `10.9.${Math.floor(i / 4)}.${i}` } });
    }
    const r = await anon.call('POST', '/api/auth/login', { username: 'hocsinhb', password: 'matkhau123' }, { headers: { 'CF-Connecting-IP': '10.200.0.1' } });
    expect(r.status).toBe(429);
    expect(r.json.error).toContain('Tài khoản này');
  });
});
