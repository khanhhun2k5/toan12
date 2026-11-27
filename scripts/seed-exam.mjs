// Nạp một đề (sinh bởi scripts/yaml_to_web.py) vào website qua API: tạo câu hỏi hàng loạt rồi tạo đề.
// Cách dùng:
//   node scripts/seed-exam.mjs exams/phuong-trinh-mat-cau.web.json --url http://127.0.0.1:8787 --user <ten-dang-nhap-gia-su>
//   (mật khẩu đọc từ biến môi trường TUTOR_PASSWORD để không lưu vào lịch sử lệnh)
// Chạy lại nhiều lần sẽ tạo câu hỏi trùng: kiểm tra trang Câu hỏi trước khi chạy lần hai.
import { readFile } from 'node:fs/promises';

const args = process.argv.slice(2);
const file = args[0];
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const base = opt('url', 'http://127.0.0.1:8787').replace(/\/$/, '');
const username = opt('user');
const password = process.env.TUTOR_PASSWORD;
if (!file || !password || !username) {
  console.error('Cần: <file.json> --user <tên đăng nhập gia sư>, và biến môi trường TUTOR_PASSWORD.');
  process.exit(1);
}

// Server kiểm tra lại toàn bộ (validateQuestion/validateExam) và trả lỗi tiếng Việt nếu sai.
const { exam, questions } = JSON.parse(await readFile(file, 'utf8'));

let cookie = '';
async function call(method, path, body) {
  const res = await fetch(base + '/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${json.error ?? ''} ${(json.errors ?? []).join('; ')}`);
  return json;
}

await call('POST', '/auth/login', { username, password });
const { created } = await call('POST', '/questions/bulk', { questions });
const input = {
  title: exam.title,
  description: exam.description,
  durationMin: exam.durationMin,
  questions: created.map((q, i) => ({ questionId: q.id, points: exam.points[i] })),
};
const { exam: saved } = await call('POST', '/exams', input);
console.log(`Đã tạo ${created.length} câu hỏi và đề "${saved.title}" (${saved.questionCount} câu, ${saved.maxScore} điểm).`);
console.log(`Mở: ${base}/t/exams/${saved.id}  |  Trình chiếu: ${base}/t/present/${saved.id}`);
