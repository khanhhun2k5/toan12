// D1Database chạy trên SQLite (WebAssembly) trong trình duyệt: đủ các hàm mà backend dùng.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';

type Row = Record<string, unknown>;
type Sqlite = Awaited<ReturnType<typeof sqlite3InitModule>>;
type Db = InstanceType<Sqlite['oo1']['DB']>;

const norm = (v: unknown) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v);

export class BrowserD1 {
  private constructor(
    private readonly lib: Sqlite,
    private db: Db,
  ) {}

  static async open(): Promise<BrowserD1> {
    const lib = await sqlite3InitModule();
    return new BrowserD1(lib, new lib.oo1.DB(':memory:'));
  }

  /** Thay toàn bộ dữ liệu bằng bản đã lưu; bỏ trống thì về database rỗng */
  load(bytes?: Uint8Array): void {
    const { capi, wasm, oo1 } = this.lib;
    this.db.close();
    this.db = new oo1.DB(':memory:');
    if (bytes) {
      const p = wasm.allocFromTypedArray(bytes);
      const flags = capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_RESIZEABLE;
      this.db.checkRc(capi.sqlite3_deserialize(this.db.pointer!, 'main', p, bytes.length, bytes.length, flags));
    }
    this.db.exec('PRAGMA foreign_keys = ON');
  }

  dump(): Uint8Array {
    return this.lib.capi.sqlite3_js_db_export(this.db.pointer!);
  }

  /** Tổng số dòng đã ghi, để biết có gì mới cần lưu */
  get writes(): number {
    return this.lib.capi.sqlite3_total_changes(this.db.pointer!);
  }

  run(sql: string, params: unknown[]) {
    const st = this.db.prepare(sql);
    try {
      if (params.length) st.bind(params as never);
      const results: Row[] = [];
      while (st.step()) results.push(st.get({}) as Row);
      const read = st.columnCount > 0;
      const changes = read ? 0 : this.db.changes();
      return { results, success: true as const, meta: { changes, last_row_id: 0, rows_read: results.length, rows_written: changes, duration: 0, changed_db: changes > 0, size_after: 0 } };
    } finally {
      st.finalize();
    }
  }

  async exec(sql: string) {
    this.db.exec(sql);
    return { count: 1, duration: 0 };
  }

  prepare(sql: string): Statement {
    return new Statement(this, sql, []);
  }

  async batch(list: Statement[]) {
    this.db.exec('BEGIN');
    try {
      const out = list.map((s) => s.execute());
      this.db.exec('COMMIT');
      return out;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
}

class Statement {
  constructor(
    private readonly d1: BrowserD1,
    private readonly sql: string,
    private readonly params: unknown[],
  ) {}

  bind(...values: unknown[]): Statement {
    return new Statement(this.d1, this.sql, values.map(norm));
  }
  execute() {
    return this.d1.run(this.sql, this.params);
  }
  async all() {
    return this.execute();
  }
  async run() {
    return this.execute();
  }
  async first(col?: string) {
    const row = this.execute().results[0];
    return row ? (col ? row[col] : row) : null;
  }
  async raw() {
    return this.execute().results.map((r) => Object.values(r));
  }
}
