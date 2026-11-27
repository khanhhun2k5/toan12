// Lượt làm bài: snapshot đề, dựng phản hồi cho học sinh (không có đáp án) và kết quả sau khi nộp.
import {
  sanitizeAnswer,
  type AnswerKey,
  type AttemptResult,
  type AttemptStart,
  type BadgeId,
  type FigureMap,
  type QuestionForStudent,
  type QuestionResult,
  type QuestionType,
  type StudentAnswer,
} from '@toan12/shared';
import { num, parseJson, strOrNull, type Row } from '../lib/db';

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
}

export const ATTEMPT_SELECT = `SELECT t.*, a.kind, a.due_at, a.oral_review, a.deleted AS assignment_deleted, e.title AS exam_title, e.duration_min
  FROM attempts t JOIN assignments a ON a.id = t.assignment_id JOIN exams e ON e.id = t.exam_id`;

/** Chỉ các trường học sinh được thấy khi đang làm: KHÔNG có answer / solution / topic. */
export function toStudentQuestion(s: SnapItem): QuestionForStudent {
  return { id: s.questionId, type: s.type, content: s.content, options: s.options, figures: s.figures, points: s.points };
}

export function parseSnapshot(row: Row): SnapItem[] {
  return parseJson<SnapItem[]>(row.snapshot, []);
}

export function buildStart(row: Row): AttemptStart {
  return {
    attemptId: row.id as string,
    assignmentId: row.assignment_id as string,
    examTitle: row.exam_title as string,
    durationMin: row.duration_min === null || row.duration_min === undefined ? null : num(row.duration_min),
    startedAt: row.started_at as string,
    questions: parseSnapshot(row).map(toStudentQuestion),
    answers: parseJson<Record<string, StudentAnswer>>(row.answers, {}),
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
