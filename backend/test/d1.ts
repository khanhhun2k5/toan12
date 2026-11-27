// Adapter giả lập D1Database trên node:sqlite (có FTS5 + JSON1) cho test.
// Mô phỏng các giới hạn quan trọng của D1: ≤ 100 tham số bind mỗi câu, batch = transaction,
// và đếm số truy vấn (Workers free: tối đa 50 truy vấn mỗi request).
import { DatabaseSync } from 'node:sqlite';

const MAX_BIND = 100;

interface Meta {
  changes: number;
  last_row_id: number;
  rows_read: number;
  rows_written: number;
  duration: number;
  changed_db: boolean;
  size_after: number;
}
interface Result<T = Record<string, unknown>> {
  results: T[];
  success: true;
  meta: Meta;
}

const meta = (changes: number, lastRowId: number, read: number): Meta => ({
  changes,
  last_row_id: lastRowId,
  rows_read: read,
  rows_written: changes,
  duration: 0,
  changed_db: changes > 0,
  size_after: 0,
});

const isRead = (sql: string) => /^\s*(select|with|pragma|explain)\b/i.test(sql) || /\breturning\b/i.test(sql);

const norm = (v: unknown): unknown => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);

export class FakeD1 {
  readonly sqlite: DatabaseSync;
  /** Tổng số câu lệnh đã chạy (mỗi câu trong batch tính 1) — test dùng để kiểm tra giới hạn 50/request. */
  queryCount = 0;

  constructor(migrations: string[]) {
    this.sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: true });
    for (const sql of migrations) this.sqlite.exec(sql);
  }

  prepare(sql: string): FakeStatement {
    return new FakeStatement(this, sql, []);
  }

  async batch<T = Record<string, unknown>>(stmts: FakeStatement[]): Promise<Result<T>[]> {
    this.sqlite.exec('BEGIN');
    try {
      const out = stmts.map((s) => s.execute() as Result<T>);
      this.sqlite.exec('COMMIT');
      return out;
    } catch (e) {
      this.sqlite.exec('ROLLBACK');
      throw e;
    }
  }

  async exec(sql: string): Promise<{ count: number; duration: number }> {
    this.sqlite.exec(sql);
    return { count: 1, duration: 0 };
  }

  /** Ép kiểu cho code production. */
  asD1(): D1Database {
    return this as unknown as D1Database;
  }
}

export class FakeStatement {
  constructor(
    private readonly d1: FakeD1,
    readonly sql: string,
    private readonly params: unknown[],
  ) {}

  bind(...values: unknown[]): FakeStatement {
    if (values.length > MAX_BIND) throw new Error(`D1_ERROR: too many SQL variables (${values.length} > ${MAX_BIND})`);
    return new FakeStatement(this.d1, this.sql, values.map(norm));
  }

  /** Chạy đồng bộ (được batch gọi trong transaction). */
  execute(): Result {
    this.d1.queryCount++;
    const st = this.d1.sqlite.prepare(this.sql);
    if (isRead(this.sql)) {
      const rows = st.all(...this.params);
      return { results: rows, success: true, meta: meta(0, 0, rows.length) };
    }
    const r = st.run(...this.params);
    return { results: [], success: true, meta: meta(Number(r.changes), Number(r.lastInsertRowid), 0) };
  }

  async all<T = Record<string, unknown>>(): Promise<Result<T>> {
    return this.execute() as Result<T>;
  }

  async run(): Promise<Result> {
    return this.execute();
  }

  async first<T = Record<string, unknown>>(col?: string): Promise<T | null> {
    const row = this.execute().results[0];
    if (!row) return null;
    return (col ? row[col] : row) as T;
  }

  async raw<T = unknown[]>(opts?: { columnNames?: boolean }): Promise<T[]> {
    this.d1.queryCount++;
    const st = this.d1.sqlite.prepare(this.sql);
    st.setReturnArrays(true);
    const rows = st.all(...this.params) as unknown as unknown[][];
    const names = opts?.columnNames ? [st.columns().map((c) => c.name)] : [];
    return [...names, ...rows] as T[];
  }
}
