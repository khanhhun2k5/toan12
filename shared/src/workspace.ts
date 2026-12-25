// Ước lượng chỗ trống cần chừa dưới mỗi câu khi in đề cho học sinh làm ra giấy.
import { splitContent } from './latex';
import type { Level, QuestionType } from './types';

/** Số dòng theo mức độ, dùng khi câu chưa có lời giải đầy đủ */
const BY_LEVEL: Record<Level, number> = { 1: 3, 2: 5, 3: 8, 4: 11 };
/** Đúng/Sai phải xét từng ý nên cần nhiều chỗ hơn */
const EXTRA: Record<QuestionType, number> = { mcq: 0, short: 0, tf: 3 };
const MAX_LINES = 18;
/** Số ký tự viết tay vừa một dòng giấy A4 */
const CHARS = 62;
const FIGURE_LINES = 6;

/** Độ dài công thức khi viết ra: mỗi lệnh LaTeX tính như một ký hiệu */
const mathLength = (tex: string) =>
  tex
    .replace(/\\(?:begin|end)\{[^}]*\}(?:\{[^}]*\})?/g, '')
    .replace(/\\(?:left|right|displaystyle|limits|quad|qquad|,|;|!)/g, '')
    .replace(/\\[a-zA-Z]+/g, 'x')
    .replace(/[{}\s^_&$]/g, '').length;

/** Số dòng viết tay để trình bày lại lời giải */
export function solutionLines(solution: string): number {
  let lines = 0;
  let run = 0; // số ký tự của dòng đang viết
  const flush = () => {
    if (run > 0) lines += Math.ceil(run / CHARS);
    run = 0;
  };
  for (const s of splitContent(solution)) {
    if (s.kind === 'tikz') {
      flush();
      lines += FIGURE_LINES;
    } else if (s.kind === 'math') {
      const rows = s.value.split(/\\\\/);
      if (s.display || rows.length > 1) {
        flush();
        for (const r of rows) lines += Math.max(1, Math.ceil(mathLength(r) / CHARS));
        // Phân số, tích phân viết cao hơn một dòng
        if (/\\(?:d?frac|int|sum)/.test(s.value)) lines += 0.5;
      } else run += mathLength(s.value);
    } else {
      s.value.split(/\n\s*\n|\\\\|\\item\b/).forEach((part, i) => {
        if (i > 0) flush();
        run += part.replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').length;
      });
    }
  }
  flush();
  return Math.ceil(lines);
}

/** Số dòng cần chừa: theo độ dài lời giải khi trình bày, hoặc theo mức độ nếu câu chưa có lời giải đầy đủ. */
export function workspaceLines(q: { type: QuestionType; level?: Level; solution?: string }): number {
  const base = BY_LEVEL[q.level ?? 2] + EXTRA[q.type];
  const solution = q.solution?.trim();
  const lines = solution ? solutionLines(solution) : 0;
  // Lời giải một dòng thường chỉ là đáp số, chưa phải bài trình bày: dùng mức độ
  if (lines <= 1) return base;
  // Thêm một dòng để viết thoáng; câu khó mà lời giải ghi tắt vẫn giữ phần lớn mức theo độ khó
  return Math.min(MAX_LINES, Math.max(Math.ceil(base * 0.6), lines + 1));
}
