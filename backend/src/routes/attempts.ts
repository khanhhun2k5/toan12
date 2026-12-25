// /api/attempts — lưu nháp, nộp bài (chấm trên snapshot), xem kết quả.
import { Hono } from 'hono';
import { computeRewards, gradeExam, xpFor, type QuestionType, type StudentAnswer } from '@toan12/shared';
import type { AppEnv } from '../env';
import { HttpError, badRequest, conflict, forbidden, notFound, readJson } from '../lib/http';
import { nowIso, parseJson, type Row } from '../lib/db';
import { assertCanViewStudent, requireAuth, requireRole } from '../middleware/auth';
import { ATTEMPT_SELECT, buildResult, buildStart, isPastTimeLimit, mergeAnswers, parseSnapshot, pausedMsAt } from '../services/attempts';
import { factFromGrading, loadFacts } from '../services/rewardFacts';
import { loadReport, sanitizeEvents, upsertStatement } from '../services/integrity';

export const attemptRoutes = new Hono<AppEnv>();
attemptRoutes.use('*', requireAuth);

async function loadAttempt(db: D1Database, id: string): Promise<Row> {
  const row = await db.prepare(`${ATTEMPT_SELECT} WHERE t.id = ?`).bind(id).first<Row>();
  if (!row) throw notFound('Không tìm thấy bài làm.');
  return row;
}

/** Thời gian ân hạn sau khi hết giờ (mạng chậm, tự nộp từ trình duyệt). */
const GRACE_MS = 2 * 60_000;

const timeUp = (row: Row) => new HttpError(409, 'Đã hết giờ làm bài, hãy nộp bài.', 'TIME_UP', undefined, { attemptId: row.id });

/** Mọi thao tác ghi khi đang tạm dừng (kể cả từ tab/máy khác) đều bị từ chối: phải bấm "Làm tiếp" trước. */
function assertNotPaused(row: Row) {
  if (row.paused_at) throw new HttpError(409, 'Bài đang tạm dừng, em bấm "Làm tiếp" trước nhé.', 'PAUSED');
}

function assertNotCancelled(row: Row) {
  if (row.assignment_deleted) throw notFound('Bài này đã được gia sư huỷ.');
}

function readAnswers(body: Record<string, unknown>, required: boolean): Record<string, unknown> | undefined {
  const a = body.answers;
  if (a === undefined && !required) return undefined;
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw badRequest('Thiếu danh sách câu trả lời.');
  if (Object.keys(a).length > 200) throw badRequest('Quá nhiều câu trả lời.');
  return a as Record<string, unknown>;
}

attemptRoutes.put('/:id/answers', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const row = await loadAttempt(db, c.req.param('id'));
  if (row.student_id !== c.get('user').id) throw forbidden();
  if (row.submitted_at) throw conflict('Bài đã nộp, không thể sửa câu trả lời.', { attemptId: row.id });
  assertNotCancelled(row);
  assertNotPaused(row);
  if (isPastTimeLimit(row, GRACE_MS)) throw timeUp(row);
  const raw = readAnswers(await readJson(c), true);
  const merged = mergeAnswers(parseSnapshot(row), parseJson<Record<string, StudentAnswer>>(row.answers, {}), raw);
  const res = await db
    .prepare('UPDATE attempts SET answers = ? WHERE id = ? AND submitted_at IS NULL AND paused_at IS NULL')
    .bind(JSON.stringify(merged), row.id)
    .run();
  if (res.meta.changes === 0) {
    // Vừa bị nộp hoặc tạm dừng ở một request song song
    assertNotPaused(await loadAttempt(db, row.id as string));
    throw conflict('Bài đã nộp, không thể sửa câu trả lời.', { attemptId: row.id });
  }
  return c.json({ ok: true, savedAt: nowIso() });
});

// Tạm dừng: lưu câu trả lời và dừng đồng hồ trong cùng một câu lệnh. Phản hồi không còn nội dung đề.
attemptRoutes.post('/:id/pause', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const row = await loadAttempt(db, id);
  if (row.student_id !== c.get('user').id) throw forbidden();
  if (row.submitted_at) throw conflict('Bài đã nộp.', { attemptId: row.id });
  assertNotCancelled(row);
  if (!row.allow_pause) throw forbidden('Gia sư không cho phép tạm dừng bài này.');
  if (row.paused_at) return c.json(buildStart(row));
  // Không có ân hạn: hết giờ thì phải nộp, không được dừng để kéo dài.
  if (isPastTimeLimit(row, 0)) throw timeUp(row);
  const raw = readAnswers(await readJson(c), false);
  const merged = mergeAnswers(parseSnapshot(row), parseJson<Record<string, StudentAnswer>>(row.answers, {}), raw);
  await db
    .prepare('UPDATE attempts SET answers = ?, paused_at = ?, pause_count = pause_count + 1 WHERE id = ? AND submitted_at IS NULL AND paused_at IS NULL')
    .bind(JSON.stringify(merged), nowIso(), id)
    .run();
  const after = await loadAttempt(db, id);
  if (after.submitted_at) throw conflict('Bài đã nộp.', { attemptId: id });
  return c.json(buildStart(after));
});

// Làm tiếp: cộng thời gian vừa nghỉ vào paused_ms. Điều kiện paused_at = ? để bấm hai lần không cộng đôi.
attemptRoutes.post('/:id/resume', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const row = await loadAttempt(db, id);
  if (row.student_id !== c.get('user').id) throw forbidden();
  if (row.submitted_at) throw conflict('Bài đã nộp.', { attemptId: row.id });
  assertNotCancelled(row);
  if (!row.paused_at) return c.json(buildStart(row));
  await db
    .prepare('UPDATE attempts SET paused_ms = ?, paused_at = NULL WHERE id = ? AND paused_at = ? AND submitted_at IS NULL')
    .bind(Math.round(pausedMsAt(row)), id, row.paused_at)
    .run();
  return c.json(buildStart(await loadAttempt(db, id)));
});

// Nhật ký giám sát: rời tab, chuyển cửa sổ, thoát toàn màn hình, sao chép. Chỉ ghi khi bài chưa nộp.
attemptRoutes.post('/:id/events', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const row = await loadAttempt(db, c.req.param('id'));
  if (row.student_id !== c.get('user').id) throw forbidden();
  if (row.submitted_at) throw conflict('Bài đã nộp.', { attemptId: row.id });
  assertNotCancelled(row);
  const body = await readJson(c);
  if (!Array.isArray(body.events)) throw badRequest('Thiếu danh sách sự kiện.');
  const events = sanitizeEvents(body.events, row.started_at as string);
  if (events.length) await upsertStatement(db, row.id as string, events).run();
  return c.json({ ok: true, accepted: events.map((e) => e.id) });
});

attemptRoutes.post('/:id/submit', requireRole('student'), async (c) => {
  const db = c.env.DB;
  const row = await loadAttempt(db, c.req.param('id'));
  const me = c.get('user');
  if (row.student_id !== me.id) throw forbidden();
  if (row.submitted_at) throw conflict('Bạn đã nộp bài này rồi.', { attemptId: row.id });
  assertNotCancelled(row);
  assertNotPaused(row);
  const body = readAnswers(await readJson(c), false);
  // Quá giờ: chỉ chấm các câu trả lời đã lưu trước hạn, bỏ qua câu trả lời gửi kèm lúc nộp.
  const raw = isPastTimeLimit(row, GRACE_MS) ? undefined : body;

  // Chấm CHỈ trên snapshot đã đóng băng lúc bắt đầu.
  const snapshot = parseSnapshot(row);
  const answers = mergeAnswers(snapshot, parseJson<Record<string, StudentAnswer>>(row.answers, {}), raw);
  const grade = gradeExam(
    snapshot.map((s) => ({ questionId: s.questionId, key: s.answer, points: s.points })),
    answers,
  );
  const candidates = row.oral_review ? grade.results.flatMap((r, index) => r.correct ? [index] : []) : [];
  const reviewIndex = candidates[Math.floor(Math.random() * candidates.length)] ?? null;
  const submittedAt = nowIso();
  const durationSec = Math.max(0, Math.round((Date.parse(submittedAt) - Date.parse(row.started_at as string) - pausedMsAt(row)) / 1000));

  // Phần thưởng trước/sau lần nộp này.
  const beforeFacts = (await loadFacts(db, [me.id], row.id as string)).get(me.id) ?? [];
  const before = computeRewards(beforeFacts);
  const types = Object.fromEntries(snapshot.map((s) => [s.questionId, s.type])) as Record<string, QuestionType>;
  const fact = factFromGrading({
    attemptId: row.id as string,
    kind: row.kind as 'homework' | 'classwork',
    submittedAt,
    dueAt: (row.due_at as string | null) ?? null,
    score10: grade.score10,
    types,
    results: grade.results,
  });
  const after = computeRewards([...beforeFacts, fact]);

  // Idempotent: chỉ một request thắng; request còn lại thấy changes = 0 → 409.
  const res = await db
    .prepare(
      `UPDATE attempts SET answers = ?, submitted_at = ?, duration_sec = ?, score = ?, max_score = ?, score10 = ?, results = ?, review_index = ?
       WHERE id = ? AND submitted_at IS NULL AND paused_at IS NULL`,
    )
    .bind(JSON.stringify(answers), submittedAt, durationSec, grade.score, grade.maxScore, grade.score10, JSON.stringify(grade.results), reviewIndex, row.id)
    .run();
  if (res.meta.changes === 0) {
    assertNotPaused(await loadAttempt(db, row.id as string));
    throw conflict('Bạn đã nộp bài này rồi.', { attemptId: row.id });
  }

  const beforeIds = new Set(before.badges.map((b) => b.id));
  return c.json(
    buildResult(
      row,
      { newBadges: after.badges.map((b) => b.id).filter((id) => !beforeIds.has(id)), xpGained: after.xp - before.xp },
      { submittedAt, durationSec, answers, ...grade },
    ),
  );
});

attemptRoutes.get('/:id', async (c) => {
  const db = c.env.DB;
  const row = await loadAttempt(db, c.req.param('id'));
  await assertCanViewStudent(c, row.student_id as string);
  if (!row.submitted_at) throw conflict('Bài làm chưa được nộp.');
  // Huy hiệu / XP của lần nộp này: tính lại từ lịch sử (huy hiệu đạt đúng ở attempt này).
  const facts = (await loadFacts(db, [row.student_id as string])).get(row.student_id as string) ?? [];
  const state = computeRewards(facts);
  const mine = facts.find((f) => f.attemptId === row.id);
  const result = buildResult(row, {
    newBadges: state.badges.filter((b) => b.attemptId === row.id).map((b) => b.id),
    xpGained: mine ? xpFor(mine) : 0,
  });
  if (c.get('user').role === 'tutor') result.integrity = await loadReport(db, row.id as string);
  return c.json(result);
});
