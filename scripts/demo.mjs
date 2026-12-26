// Bản dùng thử: `npm run demo` rồi mở http://localhost:8788
// Dữ liệu mẫu nằm ở backend/.wrangler/demo, tách hẳn database trên máy và database thật.
// `npm run demo -- --reset` tạo lại dữ liệu mẫu từ đầu.
import { execSync, spawn } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { PASSWORD, seedData } from './demo-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backend = path.join(root, 'backend');
const store = path.join(backend, '.wrangler', 'demo');
const done = path.join(store, 'ready.txt');
const PORT = 8788;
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

  await seedData(client, db);
  await proxy.dispose();
}
