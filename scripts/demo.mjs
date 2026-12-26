// Bản dùng thử: `npm run demo` rồi mở http://localhost:8788
// Dữ liệu mẫu nằm ở backend/.wrangler/demo, tách hẳn database trên máy và database thật.
// `npm run demo -- --reset` tạo lại dữ liệu mẫu từ đầu.
import { execSync, spawn } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backend = path.join(root, 'backend');
const store = path.join(backend, '.wrangler', 'demo');
const done = path.join(store, 'ready.txt');
const PORT = 8788;
const PASSWORD = 'matkhau123';
const DAY = 86_400_000;
const sh = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, CI: '1' } });

if (process.argv.includes('--reset') || (existsSync(store) && !existsSync(done))) rmSync(store, { recursive: true, force: true });
if (!process.argv.includes('--no-build')) sh('npm run build');
// Luôn chạy migration: dữ liệu mẫu tạo từ bản cũ cũng được nâng cấp, không mất gì
sh('npx wrangler d1 migrations apply DB --local --persist-to .wrangler/demo', backend);
if (!existsSync(done)) {
  await seed();
  writeFileSync(done, new Date().toISOString());
}
console.log(`\nBản dùng thử: http://localhost:${PORT}\nMật khẩu chung: ${PASSWORD}\n  Gia sư: giasu\n  Học sinh: hoaian, quocbinh, minhchi, tiendung\n  Phụ huynh: phuhuynh\n`);
if (!process.argv.includes('--seed-only')) spawn(`npx wrangler dev --port ${PORT} --persist-to .wrangler/demo`, { cwd: backend, stdio: 'inherit', shell: true });

// ---------- Tạo dữ liệu ----------
async function seed() {
  const { build } = await import('esbuild');
  const { getPlatformProxy } = await import('wrangler');
  const bundle = path.join(store, 'app.mjs');
  await build({ entryPoints: [path.join(backend, 'src/app.ts')], bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error' });
  const { app } = await import(pathToFileURL(bundle).href);
  const proxy = await getPlatformProxy({ configPath: path.join(backend, 'wrangler.jsonc'), persist: { path: path.join(store, 'v3') } });
  const db = proxy.env.DB;
  const env = { DB: db, JWT_SECRET: 'chi-dung-de-tao-du-lieu-mau-tren-may', SETUP_TOKEN: 'mau' };

  const client = async (username) => {
    let cookie = '';
    const call = async (method, url, body) => {
      const res = await app.request('/api' + url, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', cookie }, body: JSON.stringify(body) }, env);
      const set = res.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      const json = await res.json();
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    };
    if (username) await call('POST', '/auth/login', { username, password: PASSWORD });
    return call;
  };

  // Bộ sinh số ngẫu nhiên cố định: lần nào tạo lại cũng ra cùng dữ liệu
  let s = 20261225;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.2;

  await (await client())('POST', '/auth/setup', { token: 'mau', username: 'giasu', password: PASSWORD, displayName: 'Ngọc Lan' });
  const tutor = await client('giasu');
  const user = async (role, username, displayName, extra = {}) => (await tutor('POST', '/users', { role, username, password: PASSWORD, displayName, ...extra })).user.id;

  const students = [
    { username: 'hoaian', name: 'Nguyễn Hoài An', skill: 0.2, gain: 2.0, tests: 24, late: 0.12, skip: 0.04, weak: 'Xác suất', days: { 1: '17:30', 4: '17:30' } },
    { username: 'quocbinh', name: 'Trần Quốc Bình', skill: 1.5, gain: -2.2, tests: 17, late: 0.2, skip: 0.22, weak: 'Tích phân', days: { 4: '15:30' } },
    { username: 'minhchi', name: 'Lê Minh Chi', skill: 2.3, gain: 0.5, tests: 20, late: 0.03, skip: 0, weak: 'Mặt cầu', days: { 1: '19:15', 4: '19:15' } },
    { username: 'tiendung', name: 'Phạm Tiến Dũng', skill: 0.4, gain: 0, tests: 2, late: 0, skip: 0, weak: 'Hàm số', days: { 1: '15:30' } },
  ];
  for (const st of students) st.id = await user('student', st.username, st.name, { school: 'THPT Mẫu' });
  await user('parent', 'phuhuynh', 'Phụ huynh em An', { childIds: [students[0].id] });

  const bank = questions(rnd);
  const all = [];
  for (let i = 0; i < bank.length; i += 40) all.push(...(await tutor('POST', '/questions/bulk', { questions: bank.slice(i, i + 40) })).created);
  const topics = [...new Set(all.map((q) => q.topic))];

  const now = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const points = { mcq: 0.25, tf: 1, short: 0.5 };
  const fix = [];
  const paid = new Set(); // học sinh|tháng đã thu tiền
  const thisMonth = new Date(now + 7 * 3_600_000).toISOString().slice(0, 7);
  const pick = (list, n) => [...list].map((q) => [rnd(), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);

  for (const st of students) {
    const me = await client(st.username);
    const span = st.tests > 5 ? 300 : 12;
    const given = [];
    for (let k = 0; k < st.tests; k++) {
      const t = k / Math.max(1, st.tests - 1);
      const at = now - (1 - t) * span * DAY - DAY * 0.6 - rnd() * 3 * DAY;
      const homework = k % 4 !== 3;
      const main = topics[(k + st.username.length) % topics.length];
      const pool = homework ? all.filter((q) => q.topic === main || q.topic === topics[(topics.indexOf(main) + 2) % topics.length]) : all;
      const list = ['mcq', 'tf', 'short'].flatMap((type) => pick(pool.filter((q) => q.type === type), { mcq: 8, tf: 2, short: 4 }[type]));
      const { exam } = await tutor('POST', '/exams', { title: homework ? `Bài về nhà ${k + 1}: ${main}` : `Kiểm tra trên lớp ${Math.ceil(k / 4)}`, description: '', durationMin: homework ? null : 45, questions: list.map((q) => ({ questionId: q.id, points: points[q.type] })) });
      const { assignments } = await tutor('POST', '/assignments', { examId: exam.id, studentIds: [st.id], kind: homework ? 'homework' : 'classwork', dueAt: null });
      const asg = assignments[0].id;
      given.push(exam.id);
      const missed = homework && k > 0 && rnd() < st.skip;
      const late = homework && !missed && rnd() < st.late;
      fix.push(db.prepare('UPDATE assignments SET assigned_at = ?, due_at = ? WHERE id = ?').bind(iso(at - 2 * DAY), homework ? iso(at + (late || missed ? -0.2 : 1) * DAY) : null, asg));
      if (missed) continue;
      const { attemptId } = await me('POST', `/assignments/${asg}/start`, {});
      const answers = {};
      for (const q of list) {
        const z = st.skill + st.gain * t - (q.level - 2) * 0.75 - (q.topic.includes(st.weak) ? 1.5 : 0) - (q.type === 'short' ? 0.4 : 0) + 0.4 + gauss() * 0.5;
        const p = 1 / (1 + Math.exp(-z));
        const right = () => rnd() < p;
        if (q.type === 'mcq') answers[q.id] = { type: 'mcq', value: right() ? q.answer.value : 'ABCD'[('ABCD'.indexOf(q.answer.value) + 1) % 4] };
        else if (q.type === 'tf') answers[q.id] = { type: 'tf', value: q.answer.value.map((v) => (rnd() < 0.35 + 0.65 * p ? v : !v)) };
        else answers[q.id] = { type: 'short', value: right() ? q.answer.value : '0' };
      }
      await me('POST', `/attempts/${attemptId}/submit`, { answers });
      const minutes = Math.round(24 + rnd() * 22);
      fix.push(db.prepare('UPDATE attempts SET started_at = ?, submitted_at = ?, duration_sec = ? WHERE id = ?').bind(iso(at - minutes * 60_000), iso(at), minutes * 60, attemptId));
    }
    // Buổi học theo lịch cố định Thứ hai và Thứ năm, thỉnh thoảng nghỉ
    for (let d = Math.min(span, 280); d >= 1; d--) {
      const date = new Date(now - d * DAY + 7 * 3_600_000);
      const day = date.getUTCDay();
      if (!st.days[day] || rnd() < 0.14) continue;
      const topic = topics[Math.floor(rnd() * topics.length)];
      const { session } = await tutor('POST', '/sessions', { studentId: st.id, date: date.toISOString().slice(0, 10), startTime: st.days[day], durationMin: 90, topic, content: 'Ôn lý thuyết và chữa bài về nhà.', tutorNote: rnd() < 0.5 ? 'Em làm bài tập trung, cần trình bày rõ hơn.' : '', rating: 3 + Math.floor(rnd() * 3), status: 'done' });
      // Mỗi buổi kèm phiếu gần ngày đó nhất
      const near = given[Math.min(given.length - 1, Math.floor((1 - d / span) * given.length))];
      if (near) await tutor('POST', `/sessions/${session.id}/sheets`, { examIds: [near] });
      if (session.date.slice(0, 7) < thisMonth) paid.add(`${st.id}|${session.date.slice(0, 7)}`);
    }
  }
  // Các tháng trước đã thu đủ, trừ tháng gần nhất của em Bình
  const last = [...paid].filter((k) => k.startsWith(students[1].id)).sort().pop();
  for (const k of paid) if (k !== last) await tutor('PUT', '/salary/payments', { studentId: k.split('|')[0], month: k.split('|')[1], paid: true });
  // Bài đang chờ làm
  const mk = async (title, studentIds, hours) => {
    const { exam } = await tutor('POST', '/exams', { title, description: '', durationMin: null, questions: pick(all, 10).map((q) => ({ questionId: q.id, points: points[q.type] })) });
    await tutor('POST', '/assignments', { examId: exam.id, studentIds, kind: 'homework', dueAt: iso(now + hours * 3_600_000) });
  };
  await mk('Ôn tập cuối tuần', students.map((x) => x.id), 20);
  await mk('Luyện đề tổng hợp', [students[0].id, students[2].id], 96);
  await tutor('POST', '/praises', { studentId: students[0].id, message: 'Em tiến bộ rất rõ ở phần tích phân, cố gắng giữ nhịp nhé!', sticker: 'rocket' });
  for (let i = 0; i < fix.length; i += 50) await db.batch(fix.slice(i, i + 50));
  await proxy.dispose();
}

/** Câu hỏi sinh theo mẫu, đáp án tính bằng công thức nên luôn đúng. */
function questions(rnd) {
  const vi = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const T = [
    ['Hàm số', 'Đạo hàm', (a) => [`Cho hàm số $y=${a}x^3+x$. Giá trị $y'(1)$ bằng`, 3 * a + 1, `$y'=${3 * a}x^2+1$ nên $y'(1)=${3 * a + 1}$.`]],
    ['Hàm số', 'Cực trị', (a) => [`Điểm cực tiểu của hàm số $y=x^3-${3 * a * a}x$ là $x$ bằng`, a, `$y'=3x^2-${3 * a * a}=0$ khi $x=\\pm ${a}$; $y'$ đổi dấu từ âm sang dương tại $x=${a}$.`]],
    ['Tích phân', 'Tính tích phân', (a) => [`Tích phân $\\int_0^{${a}} 2x\\,dx$ bằng`, a * a, `$\\int_0^{${a}} 2x\\,dx=x^2\\big|_0^{${a}}=${a * a}$.`]],
    ['Tích phân', 'Diện tích hình phẳng', (a) => [`Diện tích hình phẳng giới hạn bởi $y=x^2$, trục hoành, $x=0$, $x=${3 * a}$ bằng`, 9 * a ** 3, `$S=\\int_0^{${3 * a}}x^2\\,dx=\\frac{${3 * a}^3}{3}=${9 * a ** 3}$.`]],
    ['Vectơ và toạ độ', 'Tích vô hướng', (a) => [`Trong không gian $Oxyz$, cho $\\vec u=(1;${a};2)$, $\\vec v=(${a};1;3)$. Tích $\\vec u\\cdot\\vec v$ bằng`, 2 * a + 6, `$\\vec u\\cdot\\vec v=${a}+${a}+6=${2 * a + 6}$.`]],
    ['Mặt cầu', 'Bán kính', (a) => [`Mặt cầu $(x-1)^2+(y+${a})^2+z^2=${(a + 1) ** 2}$ có bán kính bằng`, a + 1, `$R^2=${(a + 1) ** 2}$ nên $R=${a + 1}$.`]],
    ['Xác suất', 'Xác suất có điều kiện', (a) => [`Cho $P(B)=0,5$ và $P(AB)=0,${a}$. Giá trị $P(A|B)$ bằng`, (2 * a) / 10, `$P(A|B)=\\frac{P(AB)}{P(B)}=\\frac{0,${a}}{0,5}=${vi((2 * a) / 10)}$.`]],
    ['Thống kê', 'Khoảng biến thiên', (a) => [`Mẫu số liệu ghép nhóm có nhóm đầu $[${a};${a + 5})$ và nhóm cuối $[${a + 20};${a + 25})$. Khoảng biến thiên bằng`, 25, `$R=${a + 25}-${a}=25$.`]],
  ];
  const out = [];
  for (const [topic, subtopic, make] of T)
    for (let a = 1; a <= 4; a++) {
      const [text, v, solution] = make(a);
      const m = (x) => `$${vi(x).replace(',', '{,}')}$`;
      const d = v < 2 ? 0.1 : 1;
      const base = { topic, subtopic, solution, tags: ['dữ liệu mẫu'], figures: {} };
      const at = Math.floor(rnd() * 4);
      const options = [v + d, v + 2 * d, v + 3 * d].map(m);
      options.splice(at, 0, m(v));
      out.push({ ...base, type: 'mcq', level: 1 + (a % 3), content: `${text}`, options, answer: { type: 'mcq', value: 'ABCD'[at] } });
      out.push({ ...base, type: 'short', level: 1 + (a % 4), content: `${text} bao nhiêu?`, options: [], answer: { type: 'short', value: vi(v) } });
      out.push({ ...base, type: 'tf', level: a, content: `${text} $T$. Xét các mệnh đề sau.`, options: [`$T=${vi(v)}$.`, `$T>${vi(v + d)}$.`, `$T<${vi(v + 2 * d)}$.`, `$T=${vi(v + 3 * d)}$.`], answer: { type: 'tf', value: [true, false, true, false] } });
    }
  return out;
}
