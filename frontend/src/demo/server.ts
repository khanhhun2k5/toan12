// "Máy chủ" của bản dùng thử: chạy nguyên backend trong trình duyệt, trên database riêng của từng khách.
// Không có lời gọi mạng nào tới /api, nên khách không đụng được vào web thật hay dữ liệu của nhau.
import { sign } from 'hono/jwt';
import type { Role } from '@toan12/shared';
import { app } from '@demo/api';
import { seedData } from '@demo/data';
import { BrowserD1 } from './d1';
import { clearSaved, readSaved, writeSaved } from './store';

const MIGRATIONS = import.meta.glob<string>('../../../backend/migrations/*.sql', { query: '?raw', import: 'default', eager: true });
const SCHEMA = `1:${Object.keys(MIGRATIONS).length}`;
/** Quá hạn này thì tạo lại, để lịch học và hạn nộp luôn quanh ngày hôm nay */
const MAX_AGE = 3 * 86_400_000;
const TOKEN = 'toan12-demo:sid';
/** Không bảo vệ gì: chìa khoá và dữ liệu cùng nằm trên máy khách */
const SECRET = 'ban-dung-thu-chay-trong-trinh-duyet';

let d1: BrowserD1;
let version = '';
let seededAt = 0;
let persistent = true;

// Mỗi tab giữ vai riêng, nhờ vậy mở được gia sư và học sinh cạnh nhau
const getToken = () => sessionStorage.getItem(TOKEN) ?? '';
const setToken = (v: string) => (v ? sessionStorage.setItem(TOKEN, v) : sessionStorage.removeItem(TOKEN));

/** Lần lượt từng việc, kể cả giữa các tab */
const locked = <T>(job: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request('toan12-demo', job) as Promise<T>) : job());

async function tokenFor(where: string, value: string): Promise<string> {
  const u = (await d1.prepare(`SELECT id, role, token_version FROM users WHERE ${where} = ? AND active = 1 ORDER BY created_at LIMIT 1`).bind(value).first()) as { id: string; role: Role; token_version: number } | null;
  return u ? sign({ sub: u.id, role: u.role, tv: u.token_version, exp: Math.floor(Date.now() / 1000) + 30 * 86_400 }, SECRET, 'HS256') : '';
}

/** Trình duyệt cấm đặt header Cookie trong Request, nên đưa cho Hono một đối tượng có đúng các phần nó đọc. */
async function handle(method: string, path: string, body: string | undefined, token: string): Promise<Response> {
  const text = async () => body ?? '';
  const headers = new Headers({ 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', Cookie: `sid=${token}` });
  const request = { method, url: location.origin + '/api' + path, headers, body: null, text, json: async () => JSON.parse(body ?? '') as unknown };
  return app.fetch(request, { DB: d1, JWT_SECRET: SECRET, SETUP_TOKEN: 'mau' });
}

async function save(): Promise<void> {
  version = crypto.randomUUID();
  if (!persistent) return;
  try {
    await writeSaved({ bytes: d1.dump(), version, seededAt, schema: SCHEMA });
  } catch {
    persistent = false; // trình duyệt chặn lưu trữ hoặc hết chỗ: vẫn dùng được, chỉ mất khi tải lại trang
  }
}

/** Nạp dữ liệu đã lưu nếu tab khác vừa đổi. Trả false khi chưa có hoặc đã cũ. */
async function sync(): Promise<boolean> {
  const saved = persistent ? await readSaved().catch(() => void (persistent = false)) : undefined;
  if (!saved || saved.schema !== SCHEMA || Date.now() - saved.seededAt > MAX_AGE) return false;
  if (saved.version !== version) {
    d1.load(saved.bytes);
    ({ version, seededAt } = saved);
  }
  return true;
}

/** Số lượt gọi API khi tạo dữ liệu mẫu, xấp xỉ, để tính phần trăm */
const SEED_CALLS = 690;

async function seed(onProgress: (percent: number) => void): Promise<void> {
  let calls = 0;
  d1.load();
  for (const f of Object.keys(MIGRATIONS).sort()) await d1.exec(MIGRATIONS[f]!);
  await seedData(async (username) => {
    const token = username ? await tokenFor('username', username) : '';
    return async (method, url, body) => {
      const res = await handle(method, url, JSON.stringify(body), token);
      const json: unknown = await res.json();
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      if (++calls % 24 === 0) {
        onProgress(Math.min(99, Math.round((calls / SEED_CALLS) * 100)));
        await new Promise((r) => setTimeout(r)); // nhường cho trình duyệt vẽ
      }
      return json;
    };
  }, d1);
  if (import.meta.env.DEV) console.info('Số lượt gọi tạo dữ liệu mẫu:', calls);
  seededAt = Date.now();
  await save();
}

async function request(method: string, path: string, body?: string): Promise<Response> {
  return locked(async () => {
    if (persistent) await sync();
    const before = d1.writes;
    const res = await handle(method, path, body, getToken());
    if (res.ok && path === '/auth/logout') setToken('');
    if (res.ok && /^\/auth\/(login|setup|password)$/.test(path) && method !== 'GET') {
      const me = path === '/auth/password' ? JSON.parse(atob(getToken().split('.')[1]!)).sub : ((await res.clone().json()) as { user: { id: string } }).user.id;
      setToken(await tokenFor('id', me));
    }
    if (d1.writes !== before) await save();
    return res;
  });
}

/** `onProgress`: phần trăm, chỉ gọi khi phải tạo dữ liệu mẫu (mất vài giây) */
export async function startServer(onProgress: (percent: number) => void): Promise<void> {
  d1 = await BrowserD1.open();
  await locked(async () => {
    if (await sync()) return;
    onProgress(0);
    await new Promise((r) => setTimeout(r, 30)); // để dòng thông báo kịp hiện
    await seed(onProgress);
  });
  const network = window.fetch.bind(window);
  window.fetch = (input, init) =>
    typeof input === 'string' && input.startsWith('/api/') ? request(init?.method ?? 'GET', input.slice(4), init?.body as string | undefined) : network(input, init);
}

export async function enterAs(role: Role): Promise<boolean> {
  const token = await locked(() => tokenFor('role', role));
  setToken(token);
  return !!token;
}

export async function resetDemo(): Promise<void> {
  setToken('');
  await locked(clearSaved).catch(() => undefined);
  location.reload();
}

