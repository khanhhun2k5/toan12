// Lượt làm bài: snapshot đề, dựng phản hồi cho học sinh (không có đáp án) và kết quả sau khi nộp.
import {
  isAnswered,
  sanitizeAnswer,
  type AnswerKey,
  type AttemptResult,
  type AttemptStart,
  type BadgeId,
  type Level,
  type FigureMap,
  type QuestionForStudent,
  type QuestionResult,
  type QuestionType,
  type StudentAnswer,
} from '@toan12/shared';
import { num, parseJson, rows, strOrNull, type Row } from '../lib/db';

/** Một câu trong attempts.snapshot — "đóng băng" nội dung + đáp án + điểm lúc học sinh bắt đầu. */
export interface SnapItem {
  questionId: string;
  points: number;
  type: QuestionType;
  content: string;
  options: string[];
  figures: FigureMap;
  answer: AnswerKey;
  solution: string;
  topic: string;
  /** Chỉ có khi đọc từ kho câu hỏi hoặc bài bắt đầu sau khi thêm trường này */
  level?: Level;
}

export const ATTEMPT_SELECT = `SELECT t.*, a.kind, a.due_at, a.oral_review, a.allow_pause, a.deleted AS assignment_deleted, e.title AS exam_title, e.duration_min
  FROM attempts t JOIN assignments a ON a.id = t.assignment_id JOIN exams e ON e.id = t.exam_id`;

/** Chỉ các trường học sinh được thấy khi đang làm: KHÔNG có answer / solution / topic. */
export function toStudentQuestion(s: SnapItem): QuestionForStudent {
  return { id: s.questionId, type: s.type, content: s.content, options: s.options, figures: s.figures, points: s.points };
}

/** Câu hỏi hiện tại của một đề, dạng SnapItem (dùng khi bắt đầu làm bài và khi in đề chưa làm). */
export async function loadExamItems(db: D1Database, examId: string): Promise<SnapItem[]> {
  const list = await rows(
    db
      .prepare(
        `SELECT eq.points AS eq_points, q.id, q.type, q.content, q.options, q.figures, q.answer, q.solution, q.topic, q.level
         FROM exam_questions eq JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = ? ORDER BY eq.position`,
      )
      .bind(examId),
  );
  return list.map((r) => ({
    questionId: r.id as string,
    points: num(r.eq_points),
    type: r.type as SnapItem['type'],
    content: r.content as string,
    options: parseJson<string[]>(r.options, []),
    figures: parseJson<SnapItem['figures']>(r.figures, {}),
    answer: parseJson<SnapItem['answer']>(r.answer, { type: 'short', value: '' }),
    solution: r.solution as string,
    topic: r.topic as string,
    level: num(r.level) as Level,
  }));
}

export function parseSnapshot(row: Row): SnapItem[] {
  return parseJson<SnapItem[]>(row.snapshot, []);
}

/** Tổng thời gian đã tạm dừng tính tới `now`, gồm cả lần đang diễn ra. */
export function pausedMsAt(row: Row, now = Date.now()): number {
  const running = row.paused_at ? Math.max(0, now - Date.parse(row.paused_at as string)) : 0;
  return num(row.paused_ms) + running;
}

/** Đã quá giờ làm bài (đã trừ thời gian tạm dừng, cộng `graceMs`)? Đề không giới hạn thời gian → false. */
export function isPastTimeLimit(row: Row, graceMs: number, now = Date.now()): boolean {
  const dur = row.duration_min as number | null;
  if (!dur) return false;
  return now - Date.parse(row.started_at as string) - pausedMsAt(row, now) > dur * 60_000 + graceMs;
}

export function buildStart(row: Row): AttemptStart {
  const snapshot = parseSnapshot(row);
  const answers = parseJson<Record<string, StudentAnswer>>(row.answers, {});
  const pausedAt = strOrNull(row.paused_at);
  return {
    attemptId: row.id as string,
    assignmentId: row.assignment_id as string,
    examTitle: row.exam_title as string,
    durationMin: row.duration_min === null || row.duration_min === undefined ? null : num(row.duration_min),
    startedAt: row.started_at as string,
    questions: pausedAt ? [] : snapshot.map(toStudentQuestion),
    answers: pausedAt ? {} : answers,
    questionCount: snapshot.length,
    answeredCount: snapshot.filter((s) => isAnswered(answers[s.questionId])).length,
    allowPause: num(row.allow_pause) === 1,
    pausedAt,
    pausedMs: num(row.paused_ms),
    pauseCount: num(row.pause_count),
  };
}

/** Làm sạch đáp án client gửi lên (theo dạng câu trong snapshot) rồi gộp vào đáp án đã lưu. */
export function mergeAnswers(
  snapshot: SnapItem[],
  existing: Record<string, StudentAnswer>,
  raw: Record<string, unknown> | undefined,
): Record<string, StudentAnswer> {
  const out = { ...existing };
  if (!raw) return out;
  for (const s of snapshot) {
    if (Object.prototype.hasOwnProperty.call(raw, s.questionId)) out[s.questionId] = sanitizeAnswer(s.type, raw[s.questionId]);
  }
  return out;
}

export function buildResult(
  row: Row,
  extra: { newBadges: BadgeId[]; xpGained: number },
  overrides?: { submittedAt: string; durationSec: number; score: number; maxScore: number; score10: number; results: QuestionResult[]; answers: Record<string, StudentAnswer> },
): AttemptResult {
  const snapshot = parseSnapshot(row);
  return {
    attemptId: row.id as string,
    assignmentId: row.assignment_id as string,
    examTitle: row.exam_title as string,
    studentId: row.student_id as string,
    startedAt: row.started_at as string,
    submittedAt: overrides?.submittedAt ?? (row.submitted_at as string),
    durationSec: overrides?.durationSec ?? num(row.duration_sec),
    pauseCount: num(row.pause_count),
    pausedSec: Math.round(num(row.paused_ms) / 1000),
    score: overrides?.score ?? num(row.score),
    maxScore: overrides?.maxScore ?? num(row.max_score),
    score10: overrides?.score10 ?? num(row.score10),
    results: overrides?.results ?? parseJson<QuestionResult[]>(row.results, []),
    questions: snapshot.map((s) => ({ ...toStudentQuestion(s), answer: s.answer, solution: s.solution, topic: s.topic })),
    answers: overrides?.answers ?? parseJson<Record<string, StudentAnswer>>(row.answers, {}),
    newBadges: extra.newBadges,
    xpGained: extra.xpGained,
  };
}

export const submittedAtOf = (row: Row): string | null => strOrNull(row.submitted_at);
