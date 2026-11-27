// Helper test: môi trường giả (D1 + ASSETS) và client có cookie jar thủ công.
import { app } from '../src/app';
import type { Bindings } from '../src/env';
import { FakeD1 } from './d1';

const migrationFiles = import.meta.glob('../migrations/*.sql', { query: '?raw', import: 'default', eager: true });

export const SETUP_TOKEN = 'setup-token-for-tests';

export function createEnv(overrides: Partial<Bindings> = {}): { env: Bindings; d1: FakeD1 } {
  const sqls = Object.keys(migrationFiles)
    .sort()
    .map((k) => migrationFiles[k]!);
  const d1 = new FakeD1(sqls);
  const env: Bindings = {
    DB: d1.asD1(),
    ASSETS: { fetch: async (req: Request | string) => new Response(`asset:${new URL(typeof req === 'string' ? req : req.url).pathname}`) } as unknown as Fetcher,
    JWT_SECRET: 'test-jwt-secret-0123456789-abcdefghijklmnop',
    SETUP_TOKEN,
    ...overrides,
  };
  return { env, d1 };
}

export interface Res {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
  headers: Headers;
  raw: Response;
}

export class Client {
  cookie = '';
  /** Số truy vấn D1 lớn nhất của 1 request (giới hạn Workers free: 50). */
  static maxQueries = 0;

  constructor(
    private env: Bindings,
    private d1: FakeD1,
  ) {}

  async call(method: string, path: string, body?: unknown, opts: { csrf?: boolean; rawBody?: string; cookie?: string; headers?: Record<string, string> } = {}): Promise<Res> {
    const headers: Record<string, string> = { ...opts.headers };
    if (body !== undefined || opts.rawBody !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.csrf !== false) headers['X-Requested-With'] = 'fetch';
    const cookie = opts.cookie ?? this.cookie;
    if (cookie) headers.Cookie = cookie;
    const before = this.d1.queryCount;
    const res = await app.request(
      path,
      { method, headers, body: opts.rawBody ?? (body === undefined ? undefined : JSON.stringify(body)) },
      this.env,
    );
    Client.maxQueries = Math.max(Client.maxQueries, this.d1.queryCount - before);
    for (const sc of res.headers.getSetCookie()) {
      const m = /^sid=([^;]*)/.exec(sc);
      if (!m) continue;
      this.cookie = m[1] && !/Max-Age=0/i.test(sc) ? `sid=${m[1]}` : '';
    }
    const text = await res.clone().text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { status: res.status, json, headers: res.headers, raw: res };
  }

  get = (p: string) => this.call('GET', p);
  post = (p: string, b?: unknown) => this.call('POST', p, b ?? {});
  put = (p: string, b?: unknown) => this.call('PUT', p, b ?? {});
  patch = (p: string, b?: unknown) => this.call('PATCH', p, b ?? {});
  del = (p: string) => this.call('DELETE', p);
}

/** Duyệt đệ quy, trả về tập tên khoá object (để kiểm tra không lộ answer/solution). */
export function collectKeys(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) v.forEach((x) => collectKeys(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      out.add(k);
      collectKeys(x, out);
    }
  }
  return out;
}
