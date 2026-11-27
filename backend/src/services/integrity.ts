// Giám sát làm bài: làm sạch sự kiện học sinh gửi lên và dựng báo cáo cho gia sư.
import { INTEGRITY_LABELS, type IntegrityEventInput, type IntegrityKind, type IntegrityReport } from '@toan12/shared';
import { num, rows, type Row } from '../lib/db';

/** Mỗi lần gửi tối đa ngần này sự kiện; mỗi bài làm lưu tối đa MAX_PER_ATTEMPT. */
export const MAX_PER_REQUEST = 50;
export const MAX_PER_ATTEMPT = 300;
const MAX_AWAY_MS = 24 * 3600_000;
/** Sai lệch đồng hồ máy học sinh được chấp nhận. */
const SKEW_MS = 5 * 60_000;

const KINDS = new Set(Object.keys(INTEGRITY_LABELS));
const ID_RE = /^[A-Za-z0-9_-]{6,40}$/;

/**
 * Lọc sự kiện hợp lệ, bỏ qua sự kiện hỏng thay vì báo lỗi (dữ liệu giám sát không được làm hỏng bài làm).
 * Thời điểm nằm ngoài [bắt đầu − lệch, bây giờ + lệch] được thay bằng thời điểm máy chủ nhận.
 */
export function sanitizeEvents(raw: unknown, startedAt: string, now = Date.now()): IntegrityEventInput[] {
  if (!Array.isArray(raw)) return [];
  const start = Date.parse(startedAt);
  const seen = new Set<string>();
  const out: IntegrityEventInput[] = [];
  for (const x of raw.slice(0, MAX_PER_REQUEST)) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    const id = typeof o.id === 'string' ? o.id : '';
    const kind = o.kind as IntegrityKind;
    if (!ID_RE.test(id) || !KINDS.has(kind) || seen.has(id)) continue;
    seen.add(id);
    const t = typeof o.at === 'string' ? Date.parse(o.at) : NaN;
    const at = Number.isFinite(t) && t >= start - SKEW_MS && t <= now + SKEW_MS ? t : now;
    const away = o.awayMs === null || o.awayMs === undefined ? null : Number(o.awayMs);
    const awayMs = away !== null && Number.isFinite(away) && away >= 0 ? Math.min(Math.round(away), MAX_AWAY_MS) : null;
    out.push({ id, kind, at: new Date(at).toISOString(), awayMs: kind === 'hidden' || kind === 'blur' ? awayMs : null });
  }
  return out;
}

/**
 * Ghi sự kiện (upsert theo client_id). Chỉ cập nhật away_ms khi giá trị mới đã biết,
 * để bản gửi lúc rời trang (chưa biết thời gian) không ghi đè bản gửi lúc quay lại.
 */
/**
 * Một câu lệnh duy nhất cho cả lô (giới hạn 50 truy vấn D1/request). Sự kiện đã có luôn được cập nhật;
 * sự kiện mới chỉ thêm khi bài chưa đủ MAX_PER_ATTEMPT (đếm một lần đầu câu lệnh nên có thể vượt tối đa một lô).
 */
export function upsertStatement(db: D1Database, attemptId: string, events: IntegrityEventInput[]): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO attempt_events (attempt_id, client_id, kind, at, away_ms)
       SELECT ?1, json_extract(j.value, '$.id'), json_extract(j.value, '$.kind'), json_extract(j.value, '$.at'), json_extract(j.value, '$.awayMs')
       FROM json_each(?2) j
       WHERE EXISTS (SELECT 1 FROM attempt_events e WHERE e.attempt_id = ?1 AND e.client_id = json_extract(j.value, '$.id'))
          OR (SELECT COUNT(*) FROM attempt_events WHERE attempt_id = ?1) < ${MAX_PER_ATTEMPT}
       ON CONFLICT (attempt_id, client_id) DO UPDATE SET away_ms = COALESCE(excluded.away_ms, away_ms)`,
    )
    .bind(attemptId, JSON.stringify(events));
}

export async function loadReport(db: D1Database, attemptId: string): Promise<IntegrityReport> {
  const list = await rows(db.prepare('SELECT kind, at, away_ms FROM attempt_events WHERE attempt_id = ? ORDER BY at, id').bind(attemptId));
  return buildReport(list);
}

export function buildReport(list: Row[]): IntegrityReport {
  const events = list.map((r) => ({
    kind: r.kind as IntegrityKind,
    at: r.at as string,
    awayMs: r.away_ms === null || r.away_ms === undefined ? null : num(r.away_ms),
  }));
  const leaves = events.filter((e) => e.kind === 'hidden' || e.kind === 'blur');
  return {
    events,
    leaveCount: leaves.length,
    awaySec: Math.round(leaves.reduce((s, e) => s + (e.awayMs ?? 0), 0) / 1000),
  };
}
