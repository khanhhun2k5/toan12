// /api/sessions — nhật ký buổi học. Học phí (fee) chốt lúc tạo từ settings.fee_per_session.
import { Hono } from 'hono';
import { isMonth, validateSession, type Session, type SessionInput } from '@toan12/shared';
import type { AppEnv } from '../env';
import { badRequest, notFound, readJson, validation } from '../lib/http';
import { nowIso, num, rows, strOrNull, type Row } from '../lib/db';
import { newId } from '../lib/ids';
import { assertCanViewStudent, requireAuth, requireRole, studentScope } from '../middleware/auth';
import { getFee, monthRange } from '../services/salary';
import { loadSheets } from '../services/sessionSheets';

export const sessionRoutes = new Hono<AppEnv>();
sessionRoutes.use('*', requireAuth);

const SELECT = 'SELECT s.*, u.display_name AS student_name FROM sessions s JOIN users u ON u.id = s.student_id';

function rowToSession(r: Row): Omit<Session, 'sheets'> {
  return {
    id: r.id as string,
    studentId: r.student_id as string,
    studentName: r.student_name as string,
    date: r.date as string,
    startTime: strOrNull(r.start_time),
    durationMin: num(r.duration_min),
    topic: r.topic as string,
    content: r.content as string,
    tutorNote: r.tutor_note as string,
    rating: r.rating === null || r.rating === undefined ? null : num(r.rating),
    status: r.status as Session['status'],
    fee: num(r.fee),
    createdAt: r.created_at as string,
  };
}

function parseInput(raw: unknown): SessionInput {
  const v = validateSession(raw);
  if (!v.ok) throw validation(v.errors);
  return v.value;
}

async function assertStudent(db: D1Database, id: string): Promise<void> {
  if (!(await db.prepare("SELECT 1 AS ok FROM users WHERE id = ? AND role = 'student'").bind(id).first())) {
    throw badRequest('Học sinh không tồn tại.');
  }
}

async function withSheets(db: D1Database, list: Row[]): Promise<Session[]> {
  const sessions = list.map(rowToSession);
  const sheets = await loadSheets(db, sessions);
  return sessions.map((s) => ({ ...s, sheets: sheets.get(s.id) ?? [] }));
}

async function loadSession(db: D1Database, id: string): Promise<Session | null> {
  const r = await db.prepare(`${SELECT} WHERE s.id = ?`).bind(id).first<Row>();
  return r ? (await withSheets(db, [r]))[0]! : null;
}

sessionRoutes.get('/', async (c) => {
  const month = c.req.query('month');
  if (month && !isMonth(month)) throw badRequest('Tháng phải có dạng YYYY-MM.');
  const scope = await studentScope(c, c.req.query('studentId') || undefined, 's.student_id');
  const where = [scope.where];
  const params = [...scope.params];
  if (month) {
    const [from, to] = monthRange(month);
    where.push('s.date BETWEEN ? AND ?');
    params.push(from, to);
  }
  const list = await rows(
    c.env.DB.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY s.date DESC, s.start_time DESC, s.created_at DESC LIMIT 500`).bind(...params),
  );
  return c.json({ sessions: await withSheets(c.env.DB, list) });
});

sessionRoutes.post('/', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const input = parseInput(await readJson(c));
  await assertStudent(db, input.studentId);
  const fee = input.status === 'done' ? await getFee(db) : 0;
  const id = newId();
  await db
    .prepare(
      `INSERT INTO sessions (id, student_id, date, start_time, duration_min, topic, content, tutor_note, rating, status, fee, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, input.studentId, input.date, input.startTime, input.durationMin, input.topic, input.content, input.tutorNote, input.rating, input.status, fee, nowIso())
    .run();
  return c.json({ session: await loadSession(db, id) });
});

sessionRoutes.put('/:id', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const input = parseInput(await readJson(c));
  const old = await db.prepare('SELECT status, fee FROM sessions WHERE id = ?').bind(id).first<Row>();
  if (!old) throw notFound('Không tìm thấy buổi học.');
  await assertStudent(db, input.studentId);
  // cancelled → 0; vẫn done → giữ fee cũ; từ cancelled sang done → lấy học phí hiện hành.
  const fee = input.status === 'cancelled' ? 0 : old.status === 'done' ? num(old.fee) : await getFee(db);
  await db
    .prepare(
      `UPDATE sessions SET student_id = ?, date = ?, start_time = ?, duration_min = ?, topic = ?, content = ?,
         tutor_note = ?, rating = ?, status = ?, fee = ? WHERE id = ?`,
    )
    .bind(input.studentId, input.date, input.startTime, input.durationMin, input.topic, input.content, input.tutorNote, input.rating, input.status, fee, id)
    .run();
  return c.json({ session: await loadSession(db, id) });
});

// Thêm phiếu (một hoặc nhiều đề) vào buổi; đề đã có trong buổi thì bỏ qua.
sessionRoutes.post('/:id/sheets', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const { examIds } = await readJson(c);
  if (!Array.isArray(examIds) || !examIds.length || examIds.length > 50 || !examIds.every((x) => typeof x === 'string')) throw badRequest('Chọn từ 1 đến 50 đề để thêm vào buổi học.');
  const unique = [...new Set(examIds as string[])];
  if (!(await db.prepare('SELECT 1 AS ok FROM sessions WHERE id = ?').bind(id).first())) throw notFound('Không tìm thấy buổi học.');
  const found = await db.prepare('SELECT COUNT(*) AS n FROM exams WHERE deleted = 0 AND id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(unique)).first<Row>();
  if (num(found?.n) !== unique.length) throw badRequest('Đề không tồn tại hoặc đã bị xoá.');
  await db.prepare('INSERT OR IGNORE INTO session_sheets (session_id, exam_id, added_at) SELECT ?, value, ? FROM json_each(?)').bind(id, nowIso(), JSON.stringify(unique)).run();
  return c.json({ session: await loadSession(db, id) });
});

// Gỡ phiếu khỏi buổi; đề và bài đã giao vẫn còn.
sessionRoutes.delete('/:id/sheets/:examId', requireRole('tutor'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const res = await db.prepare('DELETE FROM session_sheets WHERE session_id = ? AND exam_id = ?').bind(id, c.req.param('examId')).run();
  if (res.meta.changes === 0) throw notFound('Buổi học không có phiếu này.');
  return c.json({ session: await loadSession(db, id) });
});

sessionRoutes.get('/:id', async (c) => {
  const s = await loadSession(c.env.DB, c.req.param('id'));
  if (!s) throw notFound('Không tìm thấy buổi học.');
  await assertCanViewStudent(c, s.studentId);
  return c.json({ session: s });
});

sessionRoutes.delete('/:id', requireRole('tutor'), async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(c.req.param('id')).run();
  if (res.meta.changes === 0) throw notFound('Không tìm thấy buổi học.');
  return c.json({ ok: true });
});
