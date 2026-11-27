// Helper D1: parse JSON an toàn + map dòng DB sang kiểu của shared.
import type { ParentInfo, StudentInfo, User } from '@toan12/shared';

export type Row = Record<string, unknown>;

export function parseJson<T>(text: unknown, fallback: T): T {
  if (typeof text !== 'string' || text === '') return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0));
export const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

export function rowToUser(r: Row): User {
  return {
    id: r.id as string,
    role: r.role as User['role'],
    username: r.username as string,
    displayName: r.display_name as string,
    active: num(r.active) === 1,
    createdAt: r.created_at as string,
  };
}

export function rowToStudent(r: Row, parentIds: string[]): StudentInfo {
  return { ...rowToUser(r), role: 'student', school: strOrNull(r.school), note: strOrNull(r.note), parentIds };
}

export function rowToParent(r: Row, childIds: string[]): ParentInfo {
  return { ...rowToUser(r), role: 'parent', phone: strOrNull(r.phone), childIds };
}

/** Gom các dòng thành Map<key, value[]>. */
export function groupBy(rows: Row[], key: string, value: string): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const r of rows) {
    const k = r[key] as string;
    const list = m.get(k);
    if (list) list.push(r[value] as string);
    else m.set(k, [r[value] as string]);
  }
  return m;
}

/** Chia mảng thành các nhóm ≤ size. */
export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * INSERT nhiều dòng bằng ít câu lệnh nhất: D1 giới hạn 100 tham số bind mỗi câu và
 * 50 truy vấn mỗi request (gói free). `rows[i]` là mảng giá trị cùng thứ tự `cols`.
 */
export function multiInsert(db: D1Database, table: string, cols: string[], rows: unknown[][]): D1PreparedStatement[] {
  const perStmt = Math.max(1, Math.floor(100 / cols.length));
  const one = `(${cols.map(() => '?').join(',')})`;
  return chunk(rows, perStmt).map((part) =>
    db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${part.map(() => one).join(',')}`).bind(...part.flat()),
  );
}

export const nowIso = (): string => new Date().toISOString();

/** Truy vấn all() trả mảng dòng (gọn hơn `.results`). */
export async function rows(stmt: D1PreparedStatement): Promise<Row[]> {
  return (await stmt.all<Row>()).results;
}
