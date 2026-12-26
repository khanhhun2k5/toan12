// Chấm điểm tự động theo cấu trúc đề THPT từ 2025:
//  - Phần I  (mcq)  : mặc định 0,25 điểm/câu
//  - Phần II (tf)   : mặc định 1 điểm/câu, đúng 1/2/3/4 ý được 0,1/0,25/0,5/1 (tỉ lệ theo điểm câu)
//  - Phần III(short): mặc định 0,5 điểm/câu
import type { AnswerKey, QuestionResult, QuestionType, StudentAnswer } from './types';

export const DEFAULT_POINTS: Record<QuestionType, number> = {
  mcq: 0.25,
  tf: 1,
  short: 0.5,
};

/** Tỉ lệ điểm câu đúng/sai theo số ý đúng (index = số ý đúng). */
export const TF_RATIO = [0, 0.1, 0.25, 0.5, 1] as const;

/** Ký tự hợp lệ trong 4 ô trả lời ngắn. */
export const SHORT_ALLOWED = /^[0-9,\-]{1,4}$/;
export const SHORT_MAX_LEN = 4;

/** Chuẩn hoá chuỗi trả lời ngắn: bỏ khoảng trắng, dấu chấm -> phẩy. */
export function normalizeShort(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/\./g, ',');
}

/** Kiểm tra chuỗi có điền được vào 4 ô không (dùng cho cả đáp án của gia sư). */
export function isValidShortAnswer(raw: string): boolean {
  const s = normalizeShort(raw);
  if (!SHORT_ALLOWED.test(s)) return false;
  // tối đa 1 dấu trừ ở đầu, tối đa 1 dấu phẩy, không kết thúc bằng phẩy
  if (s.indexOf('-') > 0 || (s.match(/-/g)?.length ?? 0) > 1) return false;
  if ((s.match(/,/g)?.length ?? 0) > 1) return false;
  if (s.endsWith(',') || s === '-' || s.startsWith(',') || s.startsWith('-,')) return false;
  return true;
}

function toNumber(s: string): number | null {
  const n = Number(normalizeShort(s).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** So sánh câu trả lời ngắn: ưu tiên so số (vd "0,50" = "0,5"), nếu không thì so chuỗi. */
export function shortEquals(student: string, key: string): boolean {
  const a = normalizeShort(student);
  const b = normalizeShort(key);
  if (a === '' || b === '') return false;
  const na = toNumber(a);
  const nb = toNumber(b);
  if (na !== null && nb !== null) return Math.abs(na - nb) < 1e-9;
  return a === b;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Chấm một câu. points = điểm tối đa của câu trong đề. */
export function gradeQuestion(
  questionId: string,
  key: AnswerKey,
  answer: StudentAnswer | undefined,
  points: number,
): QuestionResult {
  const base: QuestionResult = { questionId, points, earned: 0, correct: false };
  if (!answer || answer.type !== key.type) {
    return key.type === 'tf' ? { ...base, tfCorrectCount: 0 } : base;
  }
  switch (key.type) {
    case 'mcq': {
      const ok = answer.value === key.value;
      return { ...base, earned: ok ? points : 0, correct: ok };
    }
    case 'tf': {
      const vals = answer.value as (boolean | null)[];
      let count = 0;
      for (let i = 0; i < 4; i++) if (vals[i] !== null && vals[i] !== undefined && vals[i] === key.value[i]) count++;
      const ratio = TF_RATIO[count] ?? 0;
      return { ...base, earned: round2(points * ratio), correct: count === 4, tfCorrectCount: count };
    }
    case 'short': {
      const v = answer.value as string | null;
      const ok = v !== null && shortEquals(v, key.value);
      return { ...base, earned: ok ? points : 0, correct: ok };
    }
  }
}

export interface GradeItem {
  questionId: string;
  key: AnswerKey;
  points: number;
}

export interface GradeSummary {
  results: QuestionResult[];
  score: number;
  maxScore: number;
  score10: number;
}

/** Chấm cả đề. */
export function gradeExam(items: GradeItem[], answers: Record<string, StudentAnswer>): GradeSummary {
  const results = items.map((it) => gradeQuestion(it.questionId, it.key, answers[it.questionId], it.points));
  const score = round2(results.reduce((s, r) => s + r.earned, 0));
  const maxScore = round2(items.reduce((s, it) => s + it.points, 0));
  const score10 = maxScore > 0 ? round2((score / maxScore) * 10) : 0;
  return { results, score, maxScore, score10 };
}

/** Câu trả lời rỗng theo dạng câu. */
export function emptyAnswer(type: QuestionType): StudentAnswer {
  switch (type) {
    case 'mcq':
      return { type: 'mcq', value: null };
    case 'tf':
      return { type: 'tf', value: [null, null, null, null] };
    case 'short':
      return { type: 'short', value: null };
  }
}

/** Câu đã được trả lời (ít nhất 1 phần)? Dùng cho thanh tiến độ làm bài. */
export function isAnswered(a: StudentAnswer | undefined): boolean {
  if (!a) return false;
  if (a.type === 'tf') return a.value.every((v) => v !== null); // thiếu một mệnh đề là chưa xong câu
  return a.value !== null && a.value !== '';
}

/** Câu đúng/sai mới chọn một phần các mệnh đề */
export const isPartial = (a: StudentAnswer | undefined): boolean => a?.type === 'tf' && !isAnswered(a) && a.value.some((v) => v !== null);

/** Kiểm tra đầu vào câu trả lời từ client (không tin client). */
export function sanitizeAnswer(type: QuestionType, raw: unknown): StudentAnswer {
  const empty = emptyAnswer(type);
  if (!raw || typeof raw !== 'object') return empty;
  const v = (raw as { value?: unknown }).value;
  switch (type) {
    case 'mcq':
      return { type: 'mcq', value: v === 'A' || v === 'B' || v === 'C' || v === 'D' ? v : null };
    case 'tf': {
      const arr = Array.isArray(v) ? v : [];
      const pick = (i: number) => (typeof arr[i] === 'boolean' ? (arr[i] as boolean) : null);
      return { type: 'tf', value: [pick(0), pick(1), pick(2), pick(3)] };
    }
    case 'short': {
      if (typeof v !== 'string') return empty;
      const s = normalizeShort(v).slice(0, SHORT_MAX_LEN);
      return { type: 'short', value: s === '' || !/^[0-9,\-]+$/.test(s) ? null : s };
    }
  }
}
