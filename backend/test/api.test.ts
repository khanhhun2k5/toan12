// Kiểm thử luồng đầy đủ qua app.request + D1 giả lập trên node:sqlite.
// Các `it` chạy tuần tự và dùng chung trạng thái (setup → người dùng → đề → giao bài → nộp → lương → thống kê).
import { beforeAll, describe, expect, it } from 'vitest';
import { vnMonth } from '@toan12/shared';
import worker from '../src/index';
import * as entry from '../src/index';
import type { Bindings } from '../src/env';
import { Client, collectKeys, createEnv, SETUP_TOKEN } from './helpers';
import type { FakeD1 } from './d1';

let env: Bindings;
let d1: FakeD1;
let tutor: Client, hs1: Client, hs2: Client, ph1: Client, ph2: Client, anon: Client;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ids: Record<string, any> = {};
const month = vnMonth();
const future = () => new Date(Date.now() + 7 * 86_400_000).toISOString();
const past = () => new Date(Date.now() - 2 * 86_400_000).toISOString();

const mcqInput = {
  type: 'mcq',
  content: 'Tính đạo hàm của hàm số $y=x^2$ tại $x=1$.',
  options: ['$1$', '$2$', '$3$', '$4$'],
  answer: { type: 'mcq', value: 'B' },
  solution: "Ta có $y'=2x$ nên $y'(1)=2$.",
  topic: 'Đạo hàm',
  level: 2,
  tags: ['đạo hàm', 'thi thử'],
  figures: {},
};
const tfInput = {
  type: 'tf',
  content: 'Cho hàm số $f(x)=x^3-3x$. Xét tính đúng sai của các mệnh đề sau.',
  options: ['Hàm số có hai cực trị.', 'Hàm số nghịch biến trên $(-1;1)$.', '$f(2)=2$.', '$f(0)=1$.'],
  answer: { type: 'tf', value: [true, true, false, false] },
  solution: 'Khảo sát hàm số.',
  topic: 'Hàm số',
  level: 3,
  tags: [],
  figures: {},
};
const shortInput = {
  type: 'short',
  content: 'Tính $\\int_0^1 2x\\,dx + 1{,}5$.',
  options: [],
  answer: { type: 'short', value: '2,5' },
  solution: 'Bằng $2{,}5$.',
  topic: 'Tích phân',
  level: 1,
  tags: ['tích phân'],
  figures: {},
};

async function login(c: Client, username: string, password: string) {
  const r = await c.post('/api/auth/login', { username, password });
  expect(r.status).toBe(200);
  return r;
}

beforeAll(() => {
  ({ env, d1 } = createEnv());
  [tutor, hs1, hs2, ph1, ph2, anon] = Array.from({ length: 6 }, () => new Client(env, d1)) as [Client, Client, Client, Client, Client, Client];
});

describe('hạ tầng chung', () => {
  it('404 JSON tiếng Việt, header bảo mật, JSON hỏng → 400, body quá lớn → 413', async () => {
    const nf = await anon.get('/api/khong-co');
    expect(nf.status).toBe(404);
    expect(nf.json).toMatchObject({ code: 'NOT_FOUND' });
    expect(nf.headers.get('cache-control')).toBe('no-store');
    expect(nf.headers.get('x-content-type-options')).toBe('nosniff');
    expect(nf.headers.get('referrer-policy')).toBe('same-origin');
    const bad = await anon.call('POST', '/api/auth/login', undefined, { rawBody: '{không phải json' });
    expect(bad.status).toBe(400);
    expect(bad.json.code).toBe('VALIDATION');
    const big = await anon.call('POST', '/api/auth/login', undefined, { rawBody: JSON.stringify({ username: 'a'.repeat(2_200_000) }) });
    expect(big.status).toBe(413);
  });

  it('đường dẫn SPA trả trang gốc, tệp /assets thiếu trả 404 không lưu cache; index.ts chỉ export default (workerd bắt buộc)', async () => {
    expect(Object.keys(entry)).toEqual(['default']);
    const res = await worker.fetch(new Request('http://localhost/bai-tap/123'), env, {} as ExecutionContext);
    expect(await res.text()).toBe('asset:/'); // mọi đường dẫn của SPA dùng chung trang gốc
    const missing = await worker.fetch(new Request('http://localhost/assets/v2/khong-co.woff2'), env, {} as ExecutionContext);
    expect(missing.status).toBe(404);
    expect(missing.headers.get('cache-control')).toBe('no-store');
    const api = await worker.fetch(new Request('http://localhost/api/auth/setup-status'), env, {} as ExecutionContext);
    expect(api.status).toBe(200);
  });

  it('chưa đăng nhập → 401; thiếu X-Requested-With khi ghi → 403', async () => {
    expect((await anon.get('/api/auth/me')).status).toBe(401);
    expect((await anon.get('/api/users')).status).toBe(401);
    const noCsrf = await anon.call('POST', '/api/auth/login', { username: 'a', password: 'b' }, { csrf: false });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.json.code).toBe('FORBIDDEN');
    // cookie rác / chữ ký sai
    expect((await anon.call('GET', '/api/auth/me', undefined, { cookie: 'sid=abc.def.ghi' })).status).toBe(401);
  });
});

describe('setup + đăng nhập', () => {
  it('setup: sai token 403, SETUP_TOKEN rỗng luôn từ chối, đúng 200, lần 2 bị chặn', async () => {
    expect((await anon.get('/api/auth/setup-status')).json).toEqual({ needsSetup: true });
    const body = { username: 'giasu', password: 'matkhau123', displayName: 'Thầy Minh' };
    expect((await anon.post('/api/auth/setup', { ...body, token: 'sai' })).status).toBe(403);
    expect((await anon.post('/api/auth/setup', body)).status).toBe(403); // thiếu token

    const { env: emptyEnv, d1: emptyD1 } = createEnv({ SETUP_TOKEN: '' });
    const c0 = new Client(emptyEnv, emptyD1);
    expect((await c0.post('/api/auth/setup', { ...body, token: '' })).status).toBe(403);

    expect((await anon.post('/api/auth/setup', { ...body, token: SETUP_TOKEN, password: '123' })).status).toBe(400);
    const ok = await tutor.post('/api/auth/setup', { ...body, token: SETUP_TOKEN });
    expect(ok.status).toBe(200);
    expect(ok.json.user).toMatchObject({ role: 'tutor', username: 'giasu', displayName: 'Thầy Minh', active: true });
    expect(JSON.stringify(ok.json)).not.toContain('password');
    const cookie = ok.raw.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/^sid=/);
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000']) expect(cookie).toContain(part);

    expect((await anon.post('/api/auth/setup', { ...body, token: SETUP_TOKEN, username: 'khac' })).status).toBe(403);
    expect((await anon.get('/api/auth/setup-status')).json).toEqual({ needsSetup: false });
    expect((await tutor.get('/api/auth/me')).json.user.username).toBe('giasu');
  });

  it('đăng nhập: thông báo chung, khoá sau 5 lần sai, đúng thì reset', async () => {
    const wrongPw = await anon.post('/api/auth/login', { username: 'giasu', password: 'saimatkhau' });
    const noUser = await anon.post('/api/auth/login', { username: 'khongtontai', password: 'saimatkhau' });
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPw.json.error).toBe('Tên đăng nhập hoặc mật khẩu không đúng.');
    expect(noUser.json.error).toBe(wrongPw.json.error);
    expect((await anon.post('/api/auth/login', { username: 'giasu' })).status).toBe(400);

    // đã sai 1 lần ở trên → 3 lần nữa vẫn 401, lần thứ 5 → 429
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) statuses.push((await anon.post('/api/auth/login', { username: 'GiaSu', password: 'sai' + i })).status);
    expect(statuses).toEqual([401, 401, 401, 429]);
    const locked = await anon.post('/api/auth/login', { username: 'giasu', password: 'matkhau123' });
    expect(locked.status).toBe(429); // đúng mật khẩu vẫn bị khoá
    expect(locked.json.code).toBe('RATE_LIMITED');

    // hết hạn khoá → đăng nhập được và bộ đếm bị xoá
    d1.sqlite.exec("UPDATE login_attempts SET locked_until = '2000-01-01T00:00:00.000Z'");
    const ok = await login(tutor, 'giasu', 'matkhau123');
    expect(ok.json.user.role).toBe('tutor');
    expect(await d1.asD1().prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE username = 'giasu'").first('n')).toBe(0);
  });
});

describe('người dùng', () => {
  it('gia sư tạo 2 học sinh + 2 phụ huynh, kiểm tra trùng/định dạng', async () => {
    const mk = (b: object) => tutor.post('/api/users', b);
    const a = await mk({ role: 'student', username: 'hs1', password: 'hocsinh1', displayName: 'Học sinh A', school: 'THPT A', note: 'Lớp 12A1' });
    const b = await mk({ role: 'student', username: 'hs2', password: 'hocsinh2', displayName: 'Trần Bình' });
    expect(a.status).toBe(200);
    expect(a.json.user).toMatchObject({ role: 'student', school: 'THPT A', note: 'Lớp 12A1', parentIds: [] });
    ids.hs1 = a.json.user.id;
    ids.hs2 = b.json.user.id;
    const p1 = await mk({ role: 'parent', username: 'ph1', password: 'phuhuynh1', displayName: 'Phụ huynh A', phone: '0901', childIds: [ids.hs1] });
    const p2 = await mk({ role: 'parent', username: 'ph2', password: 'phuhuynh2', displayName: 'Phụ huynh Bình', childIds: [ids.hs2] });
    expect(p1.json.user).toMatchObject({ role: 'parent', phone: '0901', childIds: [ids.hs1] });
    ids.ph1 = p1.json.user.id;
    ids.ph2 = p2.json.user.id;

    expect((await mk({ role: 'student', username: 'HS1', password: 'abcdef', displayName: 'Trùng' })).status).toBe(409);
    expect((await mk({ role: 'student', username: 'a b', password: 'abcdef', displayName: 'X' })).status).toBe(400);
    expect((await mk({ role: 'student', username: 'hs9', password: '12345', displayName: 'X' })).status).toBe(400);
    expect((await mk({ role: 'parent', username: 'ph9', password: 'abcdef', displayName: 'X', childIds: ['khongco'] })).status).toBe(400);
    expect((await mk({ role: 'tutor', username: 'gv2', password: 'abcdef', displayName: 'X' })).status).toBe(400);
    expect((await tutor.call('POST', '/api/users', { role: 'student' }, { csrf: false })).status).toBe(403);

    const list = await tutor.get('/api/users');
    expect(list.json.students).toHaveLength(2);
    expect(list.json.parents).toHaveLength(2);
    expect(list.json.students.find((s: { id: string }) => s.id === ids.hs1).parentIds).toEqual([ids.ph1]);
    expect(Object.keys((await tutor.get('/api/users?role=student')).json)).toEqual(['students']);
    expect((await tutor.get('/api/users?role=tutor')).status).toBe(400);
  });

  it('đăng nhập 4 tài khoản; HS/PH không vào được /users', async () => {
    await login(hs1, 'hs1', 'hocsinh1');
    await login(hs2, 'hs2', 'hocsinh2');
    await login(ph1, 'ph1', 'phuhuynh1');
    await login(ph2, 'ph2', 'phuhuynh2');
    expect((await hs1.get('/api/users')).status).toBe(403);
    expect((await ph1.get('/api/questions')).status).toBe(403);
    expect((await hs1.get('/api/exams')).status).toBe(403);
  });
});

describe('câu hỏi + tìm kiếm', () => {
  it('tạo mcq/tf/short, từ chối dữ liệu sai', async () => {
    for (const [key, input] of [['mcq', mcqInput], ['tf', tfInput], ['short', shortInput]] as const) {
      const r = await tutor.post('/api/questions', input);
      expect(r.status).toBe(200);
      expect(r.json.question.type).toBe(key);
      ids[key] = r.json.question.id;
    }
    expect((await tutor.get(`/api/questions/${ids.mcq}`)).json.question).toMatchObject({ topic: 'Đạo hàm', tags: ['đạo hàm', 'thi thử'] });
    const bad = await tutor.post('/api/questions', { ...mcqInput, options: ['chỉ một'] });
    expect(bad.status).toBe(400);
    expect(bad.json.code).toBe('VALIDATION');
    expect(bad.json.errors.length).toBeGreaterThan(0);
    expect((await tutor.post('/api/questions', { ...shortInput, answer: { type: 'short', value: 'abc' } })).status).toBe(400);
    expect((await tutor.get('/api/questions/khongco')).status).toBe(404);
  });

  it('tìm "dao ham" không dấu khớp chủ đề "Đạo hàm"; ký tự lạ không gây lỗi', async () => {
    const r = await tutor.get('/api/questions?q=' + encodeURIComponent('dao ham'));
    expect(r.status).toBe(200);
    expect(r.json.items.map((q: { id: string }) => q.id)).toEqual([ids.mcq]);
    expect(r.json.total).toBe(1);
    expect((await tutor.get('/api/questions?q=' + encodeURIComponent('ĐẠO HÀM'))).json.total).toBe(1);
    expect((await tutor.get('/api/questions?q=' + encodeURIComponent('dao ha'))).json.total).toBe(1); // tiền tố
    expect((await tutor.get('/api/questions?q=' + encodeURIComponent('tich phan'))).json.items[0].id).toBe(ids.short);
    for (const weird of ['" OR *', '"', '*', 'NEAR(', "a' OR 1=1 --", '():^-', '   ']) {
      const w = await tutor.get('/api/questions?q=' + encodeURIComponent(weird));
      expect(w.status, weird).toBe(200);
    }
    expect((await tutor.get('/api/questions?q=' + encodeURIComponent('khongcotuhoanloan'))).json.total).toBe(0);
    // không q → mọi câu; lọc type/level/topic + phân trang
    const all = await tutor.get('/api/questions');
    expect(all.json.total).toBe(3);
    expect((await tutor.get('/api/questions?type=tf')).json.items.map((q: { id: string }) => q.id)).toEqual([ids.tf]);
    expect((await tutor.get('/api/questions?level=1')).json.items.map((q: { id: string }) => q.id)).toEqual([ids.short]);
    expect((await tutor.get('/api/questions?topic=' + encodeURIComponent('Hàm số'))).json.total).toBe(1);
    const p = await tutor.get('/api/questions?page=2&pageSize=2');
    expect(p.json).toMatchObject({ page: 2, pageSize: 2, total: 3 });
    expect(p.json.items).toHaveLength(1);
    expect((await tutor.get('/api/questions?type=xyz')).status).toBe(400);
    // kết hợp q + type
    expect((await tutor.get('/api/questions?q=ham&type=tf')).json.items.map((q: { id: string }) => q.id)).toEqual([ids.tf]);
  });

  it('bulk: tạo nhiều câu trong 1 transaction, lỗi 1 câu thì không tạo câu nào, tối đa 100', async () => {
    const r = await tutor.post('/api/questions/bulk', { questions: [{ ...mcqInput, topic: 'Nguyên hàm' }, { ...shortInput, topic: 'Nguyên hàm' }] });
    expect(r.status).toBe(200);
    expect(r.json.created).toHaveLength(2);
    ids.bulk1 = r.json.created[0].id;
    expect((await tutor.get('/api/questions?q=nguyen+ham')).json.total).toBe(2);

    const bad = await tutor.post('/api/questions/bulk', { questions: [mcqInput, { ...mcqInput, content: '' }] });
    expect(bad.status).toBe(400);
    expect(bad.json.errors[0]).toMatch(/^Câu 2:/);
    expect((await tutor.get('/api/questions')).json.total).toBe(5);

    expect((await tutor.post('/api/questions/bulk', { questions: [] })).status).toBe(400);
    expect((await tutor.post('/api/questions/bulk', { questions: Array(101).fill(mcqInput) })).status).toBe(400);
    const hundred = await tutor.post('/api/questions/bulk', { questions: Array(100).fill({ ...shortInput, topic: 'Hàng loạt' }) });
    expect(hundred.status).toBe(200);
    expect(hundred.json.created).toHaveLength(100);
    const topics = (await tutor.get('/api/questions/topics')).json.topics as { topic: string; count: number }[];
    expect(topics[0]).toEqual({ topic: 'Hàng loạt', count: 100, subtopics: [] });
    expect(topics.find((t) => t.topic === 'Đạo hàm')?.count).toBe(1);
    // dọn 100 câu hàng loạt để các số liệu sau gọn
    d1.sqlite.exec("DELETE FROM questions WHERE topic = 'Hàng loạt'");
  });

  it('sửa câu hỏi cập nhật chỉ mục tìm kiếm; xoá mềm loại khỏi kết quả', async () => {
    const upd = await tutor.put(`/api/questions/${ids.bulk1}`, { ...mcqInput, topic: 'Lượng giác', content: 'Giải phương trình $\\sin x=0$.' });
    expect(upd.status).toBe(200);
    expect(upd.json.question.topic).toBe('Lượng giác');
    expect((await tutor.get('/api/questions?q=nguyen+ham')).json.total).toBe(1); // câu còn lại
    expect((await tutor.get('/api/questions?q=luong+giac')).json.items[0].id).toBe(ids.bulk1);
    expect((await tutor.put('/api/questions/khongco', mcqInput)).status).toBe(404);
    expect((await tutor.del(`/api/questions/${ids.bulk1}`)).json).toEqual({ ok: true });
    expect((await tutor.get('/api/questions?q=luong+giac')).json.total).toBe(0);
    expect((await tutor.get(`/api/questions/${ids.bulk1}`)).status).toBe(404);
    expect((await tutor.del(`/api/questions/${ids.bulk1}`)).status).toBe(404);
  });
});

describe('đề + giao bài + làm bài', () => {
  it('tạo đề (kiểm tra câu tồn tại), liệt kê, sửa', async () => {
    const ref = [
      { questionId: ids.mcq, points: 0.25 },
      { questionId: ids.tf, points: 1 },
      { questionId: ids.short, points: 0.5 },
    ];
    const r = await tutor.post('/api/exams', { title: 'Đề kiểm tra đạo hàm', description: 'Chương 1', durationMin: 45, questions: ref });
    expect(r.status).toBe(200);
    expect(r.json.exam).toMatchObject({ title: 'Đề kiểm tra đạo hàm', questionCount: 3, maxScore: 1.75, durationMin: 45 });
    expect(r.json.exam.questions.map((q: { questionId: string }) => q.questionId)).toEqual([ids.mcq, ids.tf, ids.short]);
    expect(r.json.exam.questions[0].question.answer).toEqual({ type: 'mcq', value: 'B' });
    ids.exam = r.json.exam.id;

    expect((await tutor.post('/api/exams', { title: 'X', description: '', durationMin: null, questions: [{ questionId: 'khongco', points: 1 }] })).status).toBe(400);
    expect((await tutor.post('/api/exams', { title: 'X', description: '', durationMin: null, questions: [{ questionId: ids.bulk1, points: 1 }] })).status).toBe(400); // đã xoá
    expect((await tutor.post('/api/exams', { title: '', questions: [] })).status).toBe(400);

    expect((await tutor.get('/api/exams?q=dao+ham')).json.exams).toHaveLength(1);
    expect((await tutor.get('/api/exams?q=hinh+hoc')).json.exams).toHaveLength(0);
    expect((await tutor.get('/api/exams')).json.exams[0]).toMatchObject({ id: ids.exam, questionCount: 3, maxScore: 1.75 });
    expect((await tutor.get(`/api/exams/${ids.exam}`)).json.exam.questions).toHaveLength(3);
    expect((await tutor.get('/api/exams/khongco')).status).toBe(404);

    // sửa tiêu đề (giữ nguyên câu) — không đổi cấu trúc điểm của test sau
    const put = await tutor.put(`/api/exams/${ids.exam}`, { title: 'Đề kiểm tra đạo hàm (v2)', description: '', durationMin: null, questions: ref });
    expect(put.json.exam).toMatchObject({ title: 'Đề kiểm tra đạo hàm (v2)', durationMin: null });
    expect((await tutor.put('/api/exams/khongco', { title: 'x', description: '', durationMin: null, questions: ref })).status).toBe(404);
  });

  it('giao bài: kiểm tra đầu vào, trạng thái pending/overdue, quyền xem', async () => {
    const a = await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs1, ids.hs2], kind: 'homework', oralReview: true, dueAt: future(), note: 'Làm trước thứ 6' });
    expect(a.status).toBe(200);
    expect(a.json.assignments).toHaveLength(2);
    expect(a.json.assignments.every((x: { status: string }) => x.status === 'pending')).toBe(true);
    expect(a.json.assignments[0]).toMatchObject({ examTitle: 'Đề kiểm tra đạo hàm (v2)', kind: 'homework', attemptId: null, score10: null, note: 'Làm trước thứ 6' });
    ids.a1 = a.json.assignments.find((x: { studentId: string }) => x.studentId === ids.hs1).id;
    ids.a1b = a.json.assignments.find((x: { studentId: string }) => x.studentId === ids.hs2).id;
    const o = await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs1], kind: 'homework', dueAt: past() });
    ids.a2 = o.json.assignments[0].id;
    expect(o.json.assignments[0].status).toBe('overdue');

    const bad = (b: object) => tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs1], kind: 'homework', dueAt: null, ...b });
    expect((await bad({ kind: 'khac' })).status).toBe(400);
    expect((await bad({ studentIds: [] })).status).toBe(400);
    expect((await bad({ studentIds: ['khongco'] })).status).toBe(400);
    expect((await bad({ studentIds: [ids.ph1] })).status).toBe(400); // phụ huynh không phải học sinh
    expect((await bad({ dueAt: 'không phải ngày' })).status).toBe(400);
    expect((await bad({ examId: 'khongco' })).status).toBe(404);
    expect((await hs1.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs1], kind: 'homework' })).status).toBe(403);

    // gia sư thấy tất cả, lọc theo status/kind/studentId
    expect((await tutor.get('/api/assignments')).json.assignments).toHaveLength(3);
    expect((await tutor.get('/api/assignments?status=overdue')).json.assignments.map((x: { id: string }) => x.id)).toEqual([ids.a2]);
    expect((await tutor.get(`/api/assignments?studentId=${ids.hs2}`)).json.assignments).toHaveLength(1);
    expect((await tutor.get('/api/assignments?kind=classwork')).json.assignments).toHaveLength(0);
    expect((await tutor.get('/api/assignments?status=abc')).status).toBe(400);
    // HS chỉ thấy bài của mình (bỏ qua studentId của người khác)
    expect((await hs1.get(`/api/assignments?studentId=${ids.hs2}`)).json.assignments.every((x: { studentId: string }) => x.studentId === ids.hs1)).toBe(true);
    // PH chỉ thấy con mình
    expect((await ph1.get('/api/assignments')).json.assignments).toHaveLength(2);
    expect((await ph1.get(`/api/assignments?studentId=${ids.hs1}`)).status).toBe(200);
    expect((await ph1.get(`/api/assignments?studentId=${ids.hs2}`)).status).toBe(403);
    expect((await ph2.get(`/api/assignments?studentId=${ids.hs1}`)).status).toBe(403);
  });

  it('HS bắt đầu: không lộ answer/solution, lưu nháp, trạng thái in_progress', async () => {
    expect((await hs2.post(`/api/assignments/${ids.a1}/start`)).status).toBe(403); // bài của HS khác
    expect((await tutor.post(`/api/assignments/${ids.a1}/start`)).status).toBe(403);
    expect((await hs1.post('/api/assignments/khongco/start')).status).toBe(404);

    const s = await hs1.post(`/api/assignments/${ids.a1}/start`);
    expect(s.status).toBe(200);
    expect(s.json.questions).toHaveLength(3);
    expect(s.json).toMatchObject({ assignmentId: ids.a1, examTitle: 'Đề kiểm tra đạo hàm (v2)', answers: {} });
    expect(s.json.questions[0]).toMatchObject({ id: ids.mcq, points: 0.25, type: 'mcq' });
    const keys = collectKeys(s.json);
    expect(keys.has('answer')).toBe(false);
    expect(keys.has('solution')).toBe(false);
    const text = JSON.stringify(s.json);
    expect(text).not.toContain('Ta có'); // lời giải
    ids.att1 = s.json.attemptId;

    // lưu nháp: đáp án rác bị làm sạch
    const save = await hs1.put(`/api/attempts/${ids.att1}/answers`, { answers: { [ids.mcq]: { type: 'mcq', value: 'Z' }, [ids.tf]: { type: 'tf', value: [true, 'x', null, false] }, khongco: { type: 'mcq', value: 'A' } } });
    expect(save.status).toBe(200);
    expect(save.json.ok).toBe(true);
    expect(typeof save.json.savedAt).toBe('string');
    expect((await hs1.put(`/api/attempts/${ids.att1}/answers`, { answers: { [ids.mcq]: { type: 'mcq', value: 'B' } } })).status).toBe(200);
    expect((await hs1.put(`/api/attempts/${ids.att1}/answers`, {})).status).toBe(400);
    expect((await hs2.put(`/api/attempts/${ids.att1}/answers`, { answers: {} })).status).toBe(403);
    expect((await tutor.put(`/api/attempts/${ids.att1}/answers`, { answers: {} })).status).toBe(403);

    // mở lại → trả bài làm dở, cùng attempt
    const again = await hs1.post(`/api/assignments/${ids.a1}/start`);
    expect(again.json.attemptId).toBe(ids.att1);
    expect(again.json.answers[ids.mcq]).toEqual({ type: 'mcq', value: 'B' });
    expect(again.json.answers[ids.tf]).toEqual({ type: 'tf', value: [true, null, null, false] });
    expect(again.json.answers.khongco).toBeUndefined();
    expect(collectKeys(again.json).has('solution')).toBe(false);

    expect((await tutor.get('/api/assignments?status=in_progress')).json.assignments.map((x: { id: string }) => x.id)).toEqual([ids.a1]);
    expect((await hs1.get(`/api/attempts/${ids.att1}`)).status).toBe(409); // chưa nộp
  });

  it('nộp bài: chấm theo thang THPT (tf đúng 3 ý = 0,5), thưởng, nộp lại 409', async () => {
    const answers = {
      [ids.mcq]: { type: 'mcq', value: 'B' },
      [ids.tf]: { type: 'tf', value: [true, true, false, true] }, // 3/4 ý đúng
      [ids.short]: { type: 'short', value: '2.5' }, // "2.5" = "2,5"
    };
    const r = await hs1.post(`/api/attempts/${ids.att1}/submit`, { answers });
    expect(r.status).toBe(200);
    const byQ = Object.fromEntries(r.json.results.map((x: { questionId: string }) => [x.questionId, x]));
    expect(byQ[ids.mcq]).toMatchObject({ earned: 0.25, correct: true });
    expect(byQ[ids.tf]).toMatchObject({ earned: 0.5, correct: false, tfCorrectCount: 3 });
    expect(byQ[ids.short]).toMatchObject({ earned: 0.5, correct: true });
    expect(r.json).toMatchObject({ score: 1.25, maxScore: 1.75, score10: 7.14, studentId: ids.hs1, attemptId: ids.att1 });
    expect(r.json.newBadges).toEqual(['first_submit', 'early_bird']); // nộp trước hạn 7 ngày
    expect(r.json.xpGained).toBe(71 + 20); // 10 XP/điểm + 20 nộp đúng hạn
    expect(r.json.questions[0]).toMatchObject({ answer: { type: 'mcq', value: 'B' } });
    expect(r.json.questions[0].solution).toContain('Ta có');
    expect(r.json.durationSec).toBeGreaterThanOrEqual(0);

    // idempotent
    const again = await hs1.post(`/api/attempts/${ids.att1}/submit`, { answers });
    expect(again.status).toBe(409);
    expect(again.json.attemptId).toBe(ids.att1);
    expect((await hs1.put(`/api/attempts/${ids.att1}/answers`, { answers })).status).toBe(409);
    const restart = await hs1.post(`/api/assignments/${ids.a1}/start`);
    expect(restart.status).toBe(409);
    expect(restart.json.attemptId).toBe(ids.att1);
    expect((await hs2.post(`/api/attempts/${ids.att1}/submit`, { answers })).status).toBe(403);
  });

  it('hỏi lại một câu đúng, chỉ gia sư được xem và cập nhật kết quả', async () => {
    const list = `/api/oral-reviews/student/${ids.hs1}`;
    const record = `/api/oral-reviews/${ids.att1}`;
    expect((await hs1.get('/api/assignments')).json.assignments.find((a: { id: string }) => a.id === ids.a1).oralReview).toBe(true);
    const reviews = (await tutor.get(list)).json.reviews;
    expect(reviews).toHaveLength(1);
    expect([ids.mcq, ids.short]).toContain(reviews[0].question.id);
    expect(reviews[0].outcome).toBeNull();
    expect((await ph1.get(list)).status).toBe(403);
    expect((await hs1.put(record, { outcome: 'independent' })).status).toBe(403);
    expect((await tutor.put(record, { outcome: 'unknown' })).status).toBe(400);
    for (const outcome of ['prompted', 'independent']) {
      expect((await tutor.put(record, { outcome })).status).toBe(200);
      expect((await tutor.get(list)).json.reviews).toEqual([{ ...reviews[0], outcome }]);
    }
  });

  it('sửa câu hỏi sau khi nộp không đổi điểm (snapshot)', async () => {
    const before = (await hs1.get(`/api/attempts/${ids.att1}`)).json;
    expect((await tutor.put(`/api/questions/${ids.mcq}`, { ...mcqInput, answer: { type: 'mcq', value: 'C' }, content: 'Nội dung đã đổi hoàn toàn' })).status).toBe(200);
    const after = await hs1.get(`/api/attempts/${ids.att1}`);
    expect(after.status).toBe(200);
    expect(after.json.score).toBe(1.25);
    expect(after.json.score10).toBe(7.14);
    expect(after.json.questions[0].answer).toEqual({ type: 'mcq', value: 'B' });
    expect(after.json.questions[0].content).toBe(mcqInput.content);
    expect(after.json.results).toEqual(before.results);
    expect(after.json.newBadges).toEqual(['first_submit', 'early_bird']);
    expect(after.json.xpGained).toBe(91);
    // trả lại câu gốc để các test sau dùng chung
    await tutor.put(`/api/questions/${ids.mcq}`, mcqInput);
  });

  it('quyền xem attempt: HS khác 403, PH liên kết 200, PH khác 403, gia sư 200', async () => {
    const url = `/api/attempts/${ids.att1}`;
    expect((await hs2.get(url)).status).toBe(403);
    expect((await ph2.get(url)).status).toBe(403);
    expect((await ph1.get(url)).status).toBe(200);
    expect((await tutor.get(url)).status).toBe(200);
    expect((await anon.get(url)).status).toBe(401);
    expect((await tutor.get('/api/attempts/khongco')).status).toBe(404);
  });

  it('trạng thái: submitted đúng hạn; quá hạn → late; nộp đồng thời chỉ 1 lần thắng', async () => {
    const list = (await tutor.get(`/api/assignments?studentId=${ids.hs1}`)).json.assignments as { id: string; status: string; score10: number | null; attemptId: string | null }[];
    expect(list.find((x) => x.id === ids.a1)).toMatchObject({ status: 'submitted', score10: 7.14, attemptId: ids.att1 });
    expect(list.find((x) => x.id === ids.a2)?.status).toBe('overdue');

    const s = await hs1.post(`/api/assignments/${ids.a2}/start`);
    ids.att2 = s.json.attemptId;
    expect((await tutor.get(`/api/assignments?studentId=${ids.hs1}`)).json.assignments.find((x: { id: string }) => x.id === ids.a2).status).toBe('overdue'); // đang làm nhưng quá hạn
    const [r1, r2] = await Promise.all([hs1.post(`/api/attempts/${ids.att2}/submit`, { answers: {} }), hs1.post(`/api/attempts/${ids.att2}/submit`, { answers: {} })]);
    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const won = r1.status === 200 ? r1 : r2;
    expect(won.json).toMatchObject({ score: 0, score10: 0, xpGained: 0, newBadges: [] }); // trễ hạn: không +20 XP
    const after = (await tutor.get(`/api/assignments?studentId=${ids.hs1}`)).json.assignments.find((x: { id: string }) => x.id === ids.a2);
    expect(after).toMatchObject({ status: 'late', score10: 0 });
    // xoá mềm bài giao chưa làm của HS2 rồi giao lại để dùng cho phần thống kê
    expect((await tutor.del(`/api/assignments/${ids.a1b}`)).json).toEqual({ ok: true });
    expect((await tutor.del(`/api/assignments/${ids.a1b}`)).status).toBe(404);
    expect((await hs2.post(`/api/assignments/${ids.a1b}/start`)).status).toBe(404);
    const re = await tutor.post('/api/assignments', { examId: ids.exam, studentIds: [ids.hs2], kind: 'homework', dueAt: future() });
    expect(re.status).toBe(200);
  });
});

describe('buổi học + lương', () => {
  const sessionBody = (o: object = {}) => ({ studentId: ids.hs1, date: `${month}-03`, startTime: '19:00', durationMin: 90, topic: 'Đạo hàm', content: 'Quy tắc tính', tutorNote: 'Em tập trung tốt', rating: 4, status: 'done', ...o });

  it('tạo buổi học: fee chốt từ settings, huỷ → 0; lương tháng = 2 buổi done × 200 000', async () => {
    const s1 = await tutor.post('/api/sessions', sessionBody());
    const s2 = await tutor.post('/api/sessions', sessionBody({ date: `${month}-10` }));
    const s3 = await tutor.post('/api/sessions', sessionBody({ date: `${month}-17`, status: 'cancelled', rating: null, startTime: null }));
    expect([s1.status, s2.status, s3.status]).toEqual([200, 200, 200]);
    expect(s1.json.session).toMatchObject({ fee: 200000, studentName: 'Học sinh A', status: 'done', rating: 4, startTime: '19:00' });
    expect(s3.json.session).toMatchObject({ fee: 0, status: 'cancelled', startTime: null });
    ids.s1 = s1.json.session.id;
    ids.s3 = s3.json.session.id;

    expect((await tutor.post('/api/sessions', sessionBody({ date: '2026-02-30' }))).status).toBe(400);
    expect((await tutor.post('/api/sessions', sessionBody({ studentId: 'khongco' }))).status).toBe(400);
    expect((await tutor.post('/api/sessions', sessionBody({ rating: 9 }))).status).toBe(400);
    expect((await hs1.post('/api/sessions', sessionBody())).status).toBe(403);

    const sal = await tutor.get(`/api/salary?month=${month}`);
    expect(sal.status).toBe(200);
    expect(sal.json).toMatchObject({ month, feePerSession: 200000, totalSessions: 2, totalAmount: 400000, paidAmount: 0 });
    expect(sal.json.rows).toEqual([{ studentId: ids.hs1, studentName: 'Học sinh A', sessions: 2, amount: 400000, paid: false, paidAt: null }]);
    expect((await tutor.get('/api/salary?month=2026-13')).status).toBe(400);
    expect((await hs1.get('/api/salary')).status).toBe(403);
  });

  it('đổi học phí chỉ áp dụng buổi mới; sửa trạng thái cập nhật fee đúng quy tắc', async () => {
    expect((await tutor.get('/api/settings')).json).toMatchObject({ feePerSession: 200000, paymentInfo: '' });
    expect((await tutor.put('/api/settings', { feePerSession: -5 })).status).toBe(400);
    expect((await tutor.put('/api/settings', { feePerSession: '250000' })).status).toBe(400);
    expect((await tutor.put('/api/settings', { feePerSession: 250000 })).json).toMatchObject({ feePerSession: 250000 });
    expect((await ph1.get('/api/settings')).status).toBe(403);

    const h2 = await tutor.post('/api/sessions', sessionBody({ studentId: ids.hs2, date: `${month}-05` }));
    expect(h2.json.session.fee).toBe(250000);
    const keep = await tutor.put(`/api/sessions/${ids.s1}`, sessionBody({ content: 'Đã sửa nội dung' }));
    expect(keep.json.session).toMatchObject({ fee: 200000, content: 'Đã sửa nội dung' }); // vẫn done → giữ fee cũ
    const cancel = await tutor.put(`/api/sessions/${h2.json.session.id}`, sessionBody({ studentId: ids.hs2, status: 'cancelled' }));
    expect(cancel.json.session.fee).toBe(0);
    const redo = await tutor.put(`/api/sessions/${h2.json.session.id}`, sessionBody({ studentId: ids.hs2, status: 'done' }));
    expect(redo.json.session.fee).toBe(250000); // từ huỷ sang done → học phí hiện hành
    await tutor.put(`/api/sessions/${h2.json.session.id}`, sessionBody({ studentId: ids.hs2, status: 'cancelled' }));
    expect((await tutor.put('/api/sessions/khongco', sessionBody())).status).toBe(404);

    const sal = (await tutor.get(`/api/salary?month=${month}`)).json;
    expect(sal.rows).toHaveLength(2); // hs2 chỉ có buổi huỷ vẫn có dòng, 0 buổi
    expect(sal.rows.find((r: { studentId: string }) => r.studentId === ids.hs2)).toMatchObject({ sessions: 0, amount: 0 });
    expect(sal).toMatchObject({ totalSessions: 2, totalAmount: 400000, feePerSession: 250000 });
    // xoá buổi
    const extra = await tutor.post('/api/sessions', sessionBody({ date: `${month}-20` }));
    expect((await tutor.del(`/api/sessions/${extra.json.session.id}`)).json).toEqual({ ok: true });
    expect((await tutor.del(`/api/sessions/${extra.json.session.id}`)).status).toBe(404);
  });

  it('đánh dấu đã trả / bỏ đánh dấu, lịch sử tháng', async () => {
    const paid = await tutor.put('/api/salary/payments', { studentId: ids.hs1, month, paid: true });
    expect(paid.status).toBe(200);
    const row = paid.json.rows.find((r: { studentId: string }) => r.studentId === ids.hs1);
    expect(row).toMatchObject({ paid: true, amount: 400000 });
    expect(typeof row.paidAt).toBe('string');
    expect(paid.json).toMatchObject({ paidAmount: 400000, totalAmount: 400000 });
    expect((await tutor.put('/api/salary/payments', { studentId: ids.hs1, month, paid: true })).status).toBe(200); // lặp lại an toàn
    const un = await tutor.put('/api/salary/payments', { studentId: ids.hs1, month, paid: false });
    expect(un.json.paidAmount).toBe(0);
    await tutor.put('/api/salary/payments', { studentId: ids.hs1, month, paid: true });
    expect((await tutor.put('/api/salary/payments', { studentId: ids.ph1, month, paid: true })).status).toBe(404);
    expect((await tutor.put('/api/salary/payments', { studentId: ids.hs1, month: 'abc', paid: true })).status).toBe(400);
    expect((await tutor.put('/api/salary/payments', { studentId: ids.hs1, month })).status).toBe(400);

    const hist = await tutor.get('/api/salary/history?months=3');
    expect(hist.json.months).toHaveLength(3);
    expect(hist.json.months[2]).toEqual({ month, sessions: 2, amount: 400000, paidAmount: 400000 });
    expect(hist.json.months[0]).toEqual({ month: expect.any(String), sessions: 0, amount: 0, paidAmount: 0 });
    // Từng học sinh: mỗi tháng một ô để vẽ bảng thu học phí
    const row1 = hist.json.students.find((r: { studentId: string }) => r.studentId === ids.hs1);
    expect(row1.months).toHaveLength(3);
    expect(row1.months[2]).toMatchObject({ month, sessions: 2, amount: 400000, paid: true });
    expect(row1.months[0]).toMatchObject({ amount: 0, paid: false });
    expect((await tutor.get('/api/salary/history?months=0')).status).toBe(400);
    expect((await tutor.get('/api/salary/history')).json.months).toHaveLength(12);
  });

  it('PH/HS chỉ xem được lương và buổi học của HS liên quan', async () => {
    const mine = await ph1.get(`/api/salary/student/${ids.hs1}?month=${month}`);
    expect(mine.status).toBe(200);
    expect(mine.json.rows).toHaveLength(1);
    expect(mine.json).toMatchObject({ totalAmount: 400000, paidAmount: 400000 });
    expect((await hs1.get(`/api/salary/student/${ids.hs1}`)).status).toBe(200);
    expect((await ph2.get(`/api/salary/student/${ids.hs1}`)).status).toBe(403);
    expect((await hs2.get(`/api/salary/student/${ids.hs1}`)).status).toBe(403);
    expect((await tutor.get(`/api/salary/student/${ids.hs2}`)).json.rows).toHaveLength(1);
    expect((await tutor.get('/api/salary/student/khongco')).status).toBe(404);

    const list = await ph1.get(`/api/sessions?month=${month}`);
    expect(list.json.sessions.every((s: { studentId: string }) => s.studentId === ids.hs1)).toBe(true);
    expect(list.json.sessions).toHaveLength(3);
    expect(list.json.sessions[0].date >= list.json.sessions[1].date).toBe(true); // mới nhất trước
    expect((await ph1.get(`/api/sessions?studentId=${ids.hs2}`)).status).toBe(403);
    expect((await ph2.get(`/api/sessions?studentId=${ids.hs1}`)).status).toBe(403);
    expect((await hs2.get(`/api/sessions?studentId=${ids.hs1}`)).json.sessions.every((s: { studentId: string }) => s.studentId === ids.hs2)).toBe(true); // HS bỏ qua studentId
    expect((await tutor.get('/api/sessions')).json.sessions.length).toBeGreaterThanOrEqual(4);
    expect((await tutor.get('/api/sessions?month=2020-01')).json.sessions).toHaveLength(0);
    expect((await tutor.get('/api/sessions?month=abc')).status).toBe(400);
    expect((await ph1.post('/api/sessions', sessionBody())).status).toBe(403);
  });
});

describe('khích lệ + thống kê', () => {
  it('khen: chỉ gia sư; tiến độ có XP/huy hiệu/lời khen; quyền xem', async () => {
    const p = await tutor.post('/api/praises', { studentId: ids.hs1, message: 'Em tiến bộ rõ rệt!', sticker: 'rocket' });
    expect(p.status).toBe(200);
    expect(p.json.praise).toMatchObject({ studentId: ids.hs1, message: 'Em tiến bộ rõ rệt!', sticker: 'rocket' });
    expect((await tutor.post('/api/praises', { studentId: ids.hs1, message: 'x', sticker: 'khac' })).status).toBe(400);
    expect((await tutor.post('/api/praises', { studentId: ids.hs1, message: 'x'.repeat(301), sticker: 'star' })).status).toBe(400);
    expect((await tutor.post('/api/praises', { studentId: ids.hs1, message: '', sticker: 'star' })).status).toBe(400);
    expect((await tutor.post('/api/praises', { studentId: 'khongco', message: 'x', sticker: 'star' })).status).toBe(404);
    expect((await hs1.post('/api/praises', { studentId: ids.hs1, message: 'tự khen', sticker: 'star' })).status).toBe(403);

    const pr = await ph1.get(`/api/progress/${ids.hs1}`);
    expect(pr.status).toBe(200);
    expect(pr.json).toMatchObject({ studentId: ids.hs1, xp: 91, level: 1, xpToNext: 9, streak: 0 });
    expect(pr.json.badges.map((b: { id: string }) => b.id)).toEqual(['first_submit', 'early_bird']);
    expect(pr.json.praises).toHaveLength(1);
    expect((await hs1.get(`/api/progress/${ids.hs1}`)).status).toBe(200);
    expect((await tutor.get(`/api/progress/${ids.hs1}`)).status).toBe(200);
    expect((await ph2.get(`/api/progress/${ids.hs1}`)).status).toBe(403);
    expect((await hs2.get(`/api/progress/${ids.hs1}`)).status).toBe(403);
    expect((await tutor.get('/api/progress/khongco')).status).toBe(404);
    expect((await hs2.get(`/api/progress/${ids.hs2}`)).json).toMatchObject({ xp: 0, level: 1, badges: [], praises: [] });
  });

  it('stats/student: hình dạng + số liệu đúng, quyền xem', async () => {
    const r = await ph1.get(`/api/stats/student/${ids.hs1}?months=6`);
    expect(r.status).toBe(200);
    const s = r.json;
    expect(s).toMatchObject({ studentId: ids.hs1, studentName: 'Học sinh A' });
    expect(s.attempts.map((t: { score10: number }) => t.score10)).toEqual([7.14, 0]);
    expect(s.attempts[0]).toMatchObject({ id: ids.att1, kind: 'homework', title: 'Đề kiểm tra đạo hàm (v2)' });
    const sum = (key: string, value: string) =>
      s.facts.filter((f: Record<string, unknown>) => f[key] === value).reduce((a: { earned: number; max: number; count: number; lost: number }, f: typeof a) => ({ earned: a.earned + f.earned, max: a.max + f.max, count: a.count + f.count, lost: a.lost + f.lost }), { earned: 0, max: 0, count: 0, lost: 0 });
    expect(sum('type', 'mcq')).toMatchObject({ earned: 0.25, max: 0.5 });
    expect(sum('type', 'tf')).toMatchObject({ earned: 0.5, max: 2 });
    expect(sum('type', 'short')).toMatchObject({ earned: 0.5, max: 1 });
    expect([...new Set(s.facts.map((f: { topic: string }) => f.topic))].sort()).toEqual(['Hàm số', 'Tích phân', 'Đạo hàm'].sort());
    expect(sum('topic', 'Đạo hàm')).toEqual({ earned: 0.25, max: 0.5, count: 2, lost: 1 });
    expect(s.homework.map((h: { status: string }) => h.status).sort()).toEqual(['late', 'submitted']);
    expect(s.sessions).toHaveLength(2);
    expect(JSON.stringify(s)).not.toMatch(/answer|solution|content/);

    expect((await hs1.get(`/api/stats/student/${ids.hs1}`)).status).toBe(200);
    expect((await tutor.get(`/api/stats/student/${ids.hs2}?months=2`)).status).toBe(200);
    expect((await ph2.get(`/api/stats/student/${ids.hs1}`)).status).toBe(403);
    expect((await hs2.get(`/api/stats/student/${ids.hs1}`)).status).toBe(403);
    expect((await tutor.get(`/api/stats/student/${ids.hs1}?months=0`)).status).toBe(400);
    expect((await tutor.get('/api/stats/student/khongco')).status).toBe(404);
  });

  it('stats/overview (gia sư) và parent/children (phụ huynh)', async () => {
    const o = await tutor.get('/api/stats/overview');
    expect(o.status).toBe(200);
    expect(o.json).toMatchObject({
      studentCount: 2,
      parentCount: 2,
      questionCount: 4, // mcq, tf, short, 1 câu bulk còn lại (câu thứ nhất đã xoá mềm)
      examCount: 1,
      pendingHomework: 1, // bài giao lại cho HS2
      overdueHomework: 0,
      sessionsThisMonth: 2,
      incomeThisMonth: 400000,
    });
    expect(o.json.recentSubmissions).toHaveLength(2);
    expect(o.json.classRows).toHaveLength(2);
    expect(o.json.classRows.find((r: { studentId: string }) => r.studentId === ids.hs1)).toMatchObject({ scores: [7.14, 0], overdue: 0, pending: 0 });
    expect(o.json.classRows.find((r: { studentId: string }) => r.studentId === ids.hs2)).toMatchObject({ scores: [], pending: 1, lastSubmittedAt: null });
    expect(o.json.recentSubmissions[0].attemptId).toBe(ids.att2); // mới nộp nhất trước
    expect((await ph1.get('/api/stats/overview')).status).toBe(403);

    const c1 = await ph1.get('/api/parent/children');
    expect(c1.status).toBe(200);
    expect(c1.json.children).toHaveLength(1);
    const kid = c1.json.children[0];
    expect(kid).toMatchObject({ id: ids.hs1, role: 'student', displayName: 'Học sinh A', lastScore10: 0, pendingHomework: 0, parentIds: [ids.ph1] });
    expect(kid.progress).toMatchObject({ xp: 91, level: 1 });
    expect(kid.progress.praises).toHaveLength(1);
    const c2 = await ph2.get('/api/parent/children');
    expect(c2.json.children[0]).toMatchObject({ id: ids.hs2, lastScore10: null, pendingHomework: 1 });
    expect((await tutor.get('/api/parent/children')).status).toBe(403);
    expect((await hs1.get('/api/parent/children')).status).toBe(403);
  });
});

describe('thu hồi phiên', () => {
  it('đổi mật khẩu thu hồi cookie cũ và cấp cookie mới', async () => {
    const oldCookie = ph2.cookie;
    expect((await ph2.put('/api/auth/password', { oldPassword: 'sai', newPassword: 'matkhaumoi' })).status).toBe(400);
    expect((await ph2.put('/api/auth/password', { oldPassword: 'phuhuynh2', newPassword: '123' })).status).toBe(400);
    expect((await ph2.put('/api/auth/password', { oldPassword: 'phuhuynh2', newPassword: 'matkhaumoi' })).json).toEqual({ ok: true });
    expect(ph2.cookie).not.toBe(oldCookie);
    expect((await ph2.get('/api/auth/me')).status).toBe(200);
    expect((await anon.call('GET', '/api/auth/me', undefined, { cookie: oldCookie })).status).toBe(401);
    expect((await anon.post('/api/auth/login', { username: 'ph2', password: 'phuhuynh2' })).status).toBe(401);
    await login(anon, 'ph2', 'matkhaumoi');
  });

  it('gia sư reset mật khẩu HS → cookie cũ 401', async () => {
    const old = hs2.cookie;
    expect((await tutor.post(`/api/users/${ids.hs2}/reset-password`, { password: '12' })).status).toBe(400);
    expect((await tutor.post(`/api/users/${ids.hs2}/reset-password`, { password: 'matkhauhs2moi' })).json).toEqual({ ok: true });
    expect((await anon.call('GET', '/api/auth/me', undefined, { cookie: old })).status).toBe(401);
    await login(hs2, 'hs2', 'matkhauhs2moi');
    expect((await tutor.post('/api/users/khongco/reset-password', { password: 'abcdef' })).status).toBe(404);
  });

  it('khoá tài khoản HS thì cookie cũ bị 401 và không đăng nhập lại được; mở khoá dùng lại được', async () => {
    expect((await hs1.get('/api/auth/me')).status).toBe(200);
    const oldCookie = hs1.cookie;
    const r = await tutor.patch(`/api/users/${ids.hs1}`, { active: false });
    expect(r.status).toBe(200);
    expect(r.json.user.active).toBe(false);
    expect((await hs1.get('/api/auth/me')).status).toBe(401);
    expect((await hs1.get('/api/assignments')).status).toBe(401);
    const relog = await anon.post('/api/auth/login', { username: 'hs1', password: 'hocsinh1' });
    expect(relog.status).toBe(401);
    expect(relog.json.error).toBe('Tên đăng nhập hoặc mật khẩu không đúng.');

    const back = await tutor.patch(`/api/users/${ids.hs1}`, { active: true, displayName: 'Học sinh A (sửa)', school: 'THPT B' });
    expect(back.json.user).toMatchObject({ active: true, displayName: 'Học sinh A (sửa)', school: 'THPT B', parentIds: [ids.ph1] });
    expect((await anon.call('GET', '/api/auth/me', undefined, { cookie: oldCookie })).status).toBe(401); // token_version đã tăng
    await login(hs1, 'hs1', 'hocsinh1');
  });

  it('PATCH phụ huynh: đổi liên kết con; không sửa được gia sư', async () => {
    const r = await tutor.patch(`/api/users/${ids.ph1}`, { childIds: [ids.hs1, ids.hs2], phone: '0999' });
    expect(r.json.user).toMatchObject({ childIds: expect.arrayContaining([ids.hs1, ids.hs2]), phone: '0999' });
    expect((await ph1.get(`/api/progress/${ids.hs2}`)).status).toBe(200); // quyền mở rộng ngay
    await tutor.patch(`/api/users/${ids.ph1}`, { childIds: [ids.hs1] });
    expect((await ph1.get(`/api/progress/${ids.hs2}`)).status).toBe(403);
    const me = (await tutor.get('/api/auth/me')).json.user;
    expect((await tutor.patch(`/api/users/${me.id}`, { active: false })).status).toBe(403);
    expect((await tutor.patch('/api/users/khongco', { active: false })).status).toBe(404);
    expect((await tutor.patch(`/api/users/${ids.hs2}`, { active: 'x' })).status).toBe(400);
  });

  it('đăng xuất xoá cookie; mọi request đều trong giới hạn 50 truy vấn D1', async () => {
    const out = await hs2.post('/api/auth/logout');
    expect(out.json).toEqual({ ok: true });
    expect(hs2.cookie).toBe('');
    expect((await hs2.get('/api/auth/me')).status).toBe(401);
    expect(Client.maxQueries).toBeGreaterThan(0);
    expect(Client.maxQueries).toBeLessThanOrEqual(50);
  });
});

describe('hồi quy sau review: giới hạn thời gian, bài đã huỷ', () => {
  it('quá giờ: không lưu nháp được (409 TIME_UP), nộp chỉ chấm câu đã lưu', async () => {
    const qs = (await tutor.get('/api/questions?type=mcq')).json.items;
    const q = qs[0];
    const ex = await tutor.post('/api/exams', { title: 'Đề 10 phút', description: '', durationMin: 10, questions: [{ questionId: q.id, points: 1 }] });
    const asg = (await tutor.post('/api/assignments', { examId: ex.json.exam.id, studentIds: [ids.hs1], kind: 'classwork', dueAt: null })).json.assignments[0];
    const st = await hs1.post(`/api/assignments/${asg.id}/start`);
    expect(st.status).toBe(200);
    const correct = q.answer.value;
    const wrong = correct === 'A' ? 'B' : 'A';
    await hs1.put(`/api/attempts/${st.json.attemptId}/answers`, { answers: { [q.id]: { type: 'mcq', value: wrong } } });
    // Lùi thời điểm bắt đầu 20 phút: đã quá 10 phút + 2 phút ân hạn
    await d1.prepare('UPDATE attempts SET started_at = ? WHERE id = ?').bind(new Date(Date.now() - 20 * 60_000).toISOString(), st.json.attemptId).run();
    const late = await hs1.put(`/api/attempts/${st.json.attemptId}/answers`, { answers: { [q.id]: { type: 'mcq', value: correct } } });
    expect(late.status).toBe(409);
    expect(late.json.code).toBe('TIME_UP');
    const sub = await hs1.post(`/api/attempts/${st.json.attemptId}/submit`, { answers: { [q.id]: { type: 'mcq', value: correct } } });
    expect(sub.status).toBe(200);
    expect(sub.json.score).toBe(0); // câu đúng gửi sau giờ bị bỏ qua
  });

  it('bài đã bị gia sư huỷ: không lưu, không nộp được', async () => {
    const qs = (await tutor.get('/api/questions?type=mcq')).json.items;
    const ex = await tutor.post('/api/exams', { title: 'Đề sẽ huỷ', description: '', durationMin: null, questions: [{ questionId: qs[0].id, points: 1 }] });
    const asg = (await tutor.post('/api/assignments', { examId: ex.json.exam.id, studentIds: [ids.hs1], kind: 'homework', dueAt: null })).json.assignments[0];
    const st = await hs1.post(`/api/assignments/${asg.id}/start`);
    expect((await tutor.del(`/api/assignments/${asg.id}`)).status).toBe(200);
    expect((await hs1.put(`/api/attempts/${st.json.attemptId}/answers`, { answers: {} })).status).toBe(404);
    expect((await hs1.post(`/api/attempts/${st.json.attemptId}/submit`, {})).status).toBe(404);
  });
});

describe('giám sát làm bài (rời tab, sao chép)', () => {
  it('HS ghi sự kiện idempotent; gia sư thấy báo cáo, HS/PH không; nộp rồi thì 409', async () => {
    const qs = (await tutor.get('/api/questions?type=mcq')).json.items;
    const ex = await tutor.post('/api/exams', { title: 'Đề giám sát', description: '', durationMin: null, questions: [{ questionId: qs[0].id, points: 1 }] });
    const asg = (await tutor.post('/api/assignments', { examId: ex.json.exam.id, studentIds: [ids.hs1], kind: 'classwork', dueAt: null })).json.assignments[0];
    const st = await hs1.post(`/api/assignments/${asg.id}/start`);
    const att = st.json.attemptId;
    const url = `/api/attempts/${att}/events`;
    const now = new Date().toISOString();

    // Rời tab: gửi lúc rời (chưa biết thời gian), rồi gửi lại khi quay về với awayMs
    expect((await hs1.post(url, { events: [{ id: 'ev-hidden-1', kind: 'hidden', at: now, awayMs: null }] })).status).toBe(200);
    const back = await hs1.post(url, {
      events: [
        { id: 'ev-hidden-1', kind: 'hidden', at: now, awayMs: 12_400 },
        { id: 'ev-copy-01', kind: 'copy', at: now, awayMs: 999 }, // copy: awayMs bị bỏ
        { id: 'ev-blur-001', kind: 'blur', at: '1999-01-01T00:00:00Z', awayMs: 3000 }, // thời điểm vô lý → giờ máy chủ
        { id: 'x', kind: 'hidden', at: now, awayMs: 1 }, // id quá ngắn → bỏ
        { id: 'ev-bad-kind', kind: 'hack', at: now, awayMs: 1 }, // loại lạ → bỏ
      ],
    });
    expect(back.status).toBe(200);
    expect(back.json.accepted).toEqual(['ev-hidden-1', 'ev-copy-01', 'ev-blur-001']);
    // Gửi lại bản "chưa biết thời gian" không ghi đè awayMs đã biết
    await hs1.post(url, { events: [{ id: 'ev-hidden-1', kind: 'hidden', at: now, awayMs: null }] });

    expect((await hs1.post(url, {})).status).toBe(400);
    expect((await tutor.post(url, { events: [] })).status).toBe(403);

    const inList = (await tutor.get('/api/assignments')).json.assignments.find((a: { id: string }) => a.id === asg.id);
    expect(inList.integrityCount).toBe(3);

    expect((await hs1.post(`/api/attempts/${att}/submit`, {})).status).toBe(200);
    expect((await hs1.post(url, { events: [{ id: 'ev-late-01', kind: 'copy', at: now, awayMs: null }] })).status).toBe(409);

    const t = await tutor.get(`/api/attempts/${att}`);
    expect(t.status).toBe(200);
    expect(t.json.integrity.leaveCount).toBe(2);
    expect(t.json.integrity.awaySec).toBe(15); // 12,4 s + 3 s
    expect(t.json.integrity.events).toHaveLength(3);
    const hidden = t.json.integrity.events.find((e: { kind: string }) => e.kind === 'hidden');
    expect(hidden.awayMs).toBe(12_400);
    expect(t.json.integrity.events.find((e: { kind: string }) => e.kind === 'copy').awayMs).toBeNull();
    expect(Date.parse(t.json.integrity.events.find((e: { kind: string }) => e.kind === 'blur').at)).toBeGreaterThan(Date.parse('2020-01-01'));

    const own = await hs1.get(`/api/attempts/${att}`);
    expect(own.status).toBe(200);
    expect(own.json.integrity).toBeUndefined();
  });
});

describe('giám sát làm bài: biên', () => {
  it('lô 50 sự kiện chỉ tốn vài truy vấn; tối đa ~300 sự kiện/bài nhưng vẫn cập nhật sự kiện đã có; PH không ghi được', async () => {
    const qs = (await tutor.get('/api/questions?type=mcq')).json.items;
    const ex = await tutor.post('/api/exams', { title: 'Đề giám sát biên', description: '', durationMin: null, questions: [{ questionId: qs[0].id, points: 1 }] });
    const asg = (await tutor.post('/api/assignments', { examId: ex.json.exam.id, studentIds: [ids.hs1], kind: 'classwork', dueAt: null })).json.assignments[0];
    const att = (await hs1.post(`/api/assignments/${asg.id}/start`)).json.attemptId;
    const url = `/api/attempts/${att}/events`;
    const at = new Date().toISOString();
    const batch = (from: number, n = 50) => Array.from({ length: n }, (_, i) => ({ id: `ev-cap-${from + i}`, kind: 'blur', at, awayMs: null }));

    const before = d1.queryCount;
    const r = await hs1.post(url, { events: [...batch(0), ...batch(50, 10)] }); // quá 50 → chỉ nhận 50
    expect(r.status).toBe(200);
    expect(r.json.accepted).toHaveLength(50);
    expect(d1.queryCount - before).toBeLessThanOrEqual(5);

    for (let k = 1; k < 7; k++) expect((await hs1.post(url, { events: batch(k * 50) })).status).toBe(200);
    const n = (await d1.prepare('SELECT COUNT(*) AS n FROM attempt_events WHERE attempt_id = ?').bind(att).first<{ n: number }>())!.n;
    expect(n).toBeGreaterThanOrEqual(300);
    expect(n).toBeLessThanOrEqual(350);
    // Đã đủ: sự kiện mới bị bỏ, sự kiện cũ vẫn cập nhật được awayMs
    await hs1.post(url, { events: [{ id: 'ev-cap-new-1', kind: 'copy', at, awayMs: null }, { id: 'ev-cap-0', kind: 'blur', at, awayMs: 4000 }] });
    expect((await d1.prepare('SELECT COUNT(*) AS n FROM attempt_events WHERE client_id = ?').bind('ev-cap-new-1').first<{ n: number }>())!.n).toBe(0);
    expect((await d1.prepare('SELECT away_ms FROM attempt_events WHERE attempt_id = ? AND client_id = ?').bind(att, 'ev-cap-0').first<{ away_ms: number }>())!.away_ms).toBe(4000);

    expect((await ph1.post(url, { events: [] })).status).toBe(403);
  });
});
