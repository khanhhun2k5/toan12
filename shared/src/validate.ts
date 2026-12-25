// Kiểm tra dữ liệu đầu vào dùng chung (frontend báo lỗi sớm, backend kiểm tra lại — không tin client).
import { t } from './i18n';
import type { ExamInput, QuestionInput, SessionInput } from './types';
import { isValidShortAnswer, normalizeShort } from './grading';
import { isDate } from './money';

export const LIMITS = {
  content: 20_000,
  option: 4_000,
  solution: 30_000,
  topic: 120,
  tag: 40,
  tags: 12,
  figureSvg: 400_000,
  figures: 8,
  examQuestions: 100,
  title: 200,
  description: 2_000,
  sessionText: 5_000,
};

export function validateQuestion(q: unknown): { ok: true; value: QuestionInput } | { ok: false; errors: string[] } {
  const e: string[] = [];
  if (!q || typeof q !== 'object') return { ok: false, errors: [t('Dữ liệu câu hỏi không hợp lệ.')] };
  const x = q as Record<string, unknown>;
  const type = x.type;
  if (type !== 'mcq' && type !== 'tf' && type !== 'short') e.push(t('Dạng câu không hợp lệ.'));
  const content = typeof x.content === 'string' ? x.content.trim() : '';
  if (!content) e.push(t('Nội dung câu hỏi không được để trống.'));
  if (content.length > LIMITS.content) e.push(t('Nội dung quá dài.'));
  const options = Array.isArray(x.options) ? x.options.map((o) => (typeof o === 'string' ? o.trim() : '')) : [];
  if (type === 'mcq' || type === 'tf') {
    if (options.length !== 4) e.push(type === 'mcq' ? t('Cần đủ 4 phương án A, B, C, D.') : t('Cần đủ 4 mệnh đề a, b, c, d.'));
    else if (options.some((o) => !o)) e.push(t('Phương án / mệnh đề không được để trống.'));
    if (options.some((o) => o.length > LIMITS.option)) e.push(t('Phương án quá dài.'));
  }
  const ans = x.answer as { type?: unknown; value?: unknown } | undefined;
  if (!ans || ans.type !== type) e.push(t('Đáp án không khớp dạng câu.'));
  else if (type === 'mcq' && !['A', 'B', 'C', 'D'].includes(ans.value as string)) e.push(t('Chọn đáp án đúng A, B, C hoặc D.'));
  else if (type === 'tf' && !(Array.isArray(ans.value) && ans.value.length === 4 && ans.value.every((v) => typeof v === 'boolean')))
    e.push(t('Đánh dấu Đúng/Sai cho cả 4 mệnh đề.'));
  else if (type === 'short' && !(typeof ans.value === 'string' && isValidShortAnswer(ans.value)))
    e.push(t('Đáp án trả lời ngắn phải điền được vào 4 ô (số, dấu "-" và ",").'));
  const solution = typeof x.solution === 'string' ? x.solution : '';
  if (solution.length > LIMITS.solution) e.push(t('Lời giải quá dài.'));
  const topic = typeof x.topic === 'string' ? x.topic.trim() : '';
  if (topic.length > LIMITS.topic) e.push(t('Tên chủ đề quá dài.'));
  const subtopic = typeof x.subtopic === 'string' ? x.subtopic.trim() : '';
  if (subtopic.length > LIMITS.topic) e.push(t('Tên dạng bài quá dài.'));
  const level = Number(x.level);
  if (![1, 2, 3, 4].includes(level)) e.push(t('Mức độ phải từ 1 đến 4.'));
  const tags = Array.isArray(x.tags)
    ? [...new Set(x.tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim()).filter(Boolean))]
    : [];
  if (tags.length > LIMITS.tags || tags.some((t) => t.length > LIMITS.tag)) e.push(t('Quá nhiều thẻ hoặc thẻ quá dài.'));
  const figures: Record<string, string> = {};
  if (x.figures && typeof x.figures === 'object') {
    const entries = Object.entries(x.figures as Record<string, unknown>);
    if (entries.length > LIMITS.figures) e.push(t('Quá nhiều hình vẽ trong một câu.'));
    for (const [k, v] of entries) {
      if (!/^tz[0-9a-f]{8}$/.test(k) || typeof v !== 'string' || !v.trimStart().startsWith('<svg')) {
        e.push(t('Hình vẽ không hợp lệ.'));
        break;
      }
      if (v.length > LIMITS.figureSvg) {
        e.push(t('Hình vẽ quá lớn.'));
        break;
      }
      figures[k] = v;
    }
  }
  if (e.length) return { ok: false, errors: e };
  return {
    ok: true,
    value: {
      type: type as QuestionInput['type'],
      content,
      options: type === 'short' ? [] : options,
      // "3.7" lưu thành "3,7" để đáp án luôn hiển thị theo cách viết của Việt Nam
      answer: (type === 'short' ? { type, value: normalizeShort(ans!.value as string) } : ans) as QuestionInput['answer'],
      solution: solution.trim(),
      topic,
      subtopic,
      level: level as QuestionInput['level'],
      tags,
      figures,
    },
  };
}

export function validateExam(x: unknown): { ok: true; value: ExamInput } | { ok: false; errors: string[] } {
  const e: string[] = [];
  if (!x || typeof x !== 'object') return { ok: false, errors: [t('Dữ liệu đề không hợp lệ.')] };
  const o = x as Record<string, unknown>;
  const title = typeof o.title === 'string' ? o.title.trim() : '';
  if (!title) e.push(t('Tên đề không được để trống.'));
  if (title.length > LIMITS.title) e.push(t('Tên đề quá dài.'));
  const description = typeof o.description === 'string' ? o.description.trim().slice(0, LIMITS.description) : '';
  const durationMin = o.durationMin === null || o.durationMin === undefined || o.durationMin === '' ? null : Number(o.durationMin);
  if (durationMin !== null && !(Number.isInteger(durationMin) && durationMin > 0 && durationMin <= 300))
    e.push(t('Thời gian làm bài từ 1 đến 300 phút.'));
  const qs = Array.isArray(o.questions) ? o.questions : [];
  if (qs.length === 0) e.push(t('Đề cần ít nhất 1 câu hỏi.'));
  if (qs.length > LIMITS.examQuestions) e.push(t('Đề tối đa 100 câu.'));
  const seen = new Set<string>();
  const questions = qs.map((q) => {
    if (!q || typeof q !== 'object') {
      e.push(t('Dữ liệu câu hỏi trong đề không hợp lệ.'));
      return { questionId: '', points: 0 };
    }
    const r = q as Record<string, unknown>;
    const questionId = typeof r.questionId === 'string' ? r.questionId : '';
    const points = Number(r.points);
    if (!questionId) e.push(t('Thiếu mã câu hỏi.'));
    else if (seen.has(questionId)) e.push(t('Một câu hỏi bị thêm hai lần vào đề.'));
    seen.add(questionId);
    if (!(Number.isFinite(points) && points > 0 && points <= 10)) e.push(t('Điểm mỗi câu phải lớn hơn 0 và không quá 10.'));
    return { questionId, points: Math.round(points * 100) / 100 };
  });
  if (e.length) return { ok: false, errors: [...new Set(e)] };
  return { ok: true, value: { title, description, durationMin, questions } };
}

export function validateSession(x: unknown): { ok: true; value: SessionInput } | { ok: false; errors: string[] } {
  const e: string[] = [];
  if (!x || typeof x !== 'object') return { ok: false, errors: [t('Dữ liệu buổi học không hợp lệ.')] };
  const o = x as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === 'string' ? (o[k] as string).trim().slice(0, LIMITS.sessionText) : '');
  const studentId = str('studentId');
  if (!studentId) e.push(t('Chọn học sinh.'));
  const date = str('date');
  if (!isDate(date)) e.push(t('Ngày học không hợp lệ.'));
  const startTime = o.startTime ? str('startTime') : null;
  if (startTime !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) e.push(t('Giờ bắt đầu dạng HH:MM.'));
  const durationMin = Number(o.durationMin ?? 90);
  if (!(Number.isInteger(durationMin) && durationMin > 0 && durationMin <= 600)) e.push(t('Thời lượng buổi học không hợp lệ.'));
  const rating = o.rating === null || o.rating === undefined || o.rating === '' ? null : Number(o.rating);
  if (rating !== null && ![1, 2, 3, 4, 5].includes(rating)) e.push(t('Đánh giá từ 1 đến 5.'));
  const status = o.status === 'cancelled' ? 'cancelled' : 'done';
  if (e.length) return { ok: false, errors: e };
  return {
    ok: true,
    value: {
      studentId,
      date,
      startTime,
      durationMin,
      topic: str('topic'),
      content: str('content'),
      tutorNote: str('tutorNote'),
      rating,
      status,
    },
  };
}
