// Xử lý nội dung LaTeX:
//  1) splitContent: tách nội dung câu hỏi thành đoạn chữ / công thức / hình TikZ để frontend render.
//  2) parseExTest: nhập nhanh nhiều câu từ định dạng gói ex_test quen thuộc của giáo viên Toán VN:
//       \begin{ex} ... \choice{..}{\True ..}{..}{..} \loigiai{..} \end{ex}
//       \begin{ex} ... \choiceTF{\True ..}{..}{\True ..}{..} \loigiai{..} \end{ex}
//       \begin{ex} ... \shortans{-1,5} \loigiai{..} \end{ex}
import { t } from './i18n';
import type { AnswerKey, Choice, Level, QuestionInput, QuestionType } from './types';
import { isValidShortAnswer, normalizeShort } from './grading';

// ---------- Hash ổn định cho mã TikZ (FNV-1a 32-bit) ----------

export function normalizeTikz(code: string): string {
  return code
    .split('\n')
    .map((l) => l.replace(/(^|[^\\])%.*$/, '$1').trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

export function tikzHash(code: string): string {
  const s = normalizeTikz(code);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return 'tz' + h.toString(16).padStart(8, '0');
}

// ---------- Tách nội dung ----------

export type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'math'; display: boolean; value: string }
  | { kind: 'tikz'; code: string; hash: string };

export const TIKZ_RE = /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g;

/**
 * Tách nội dung thành các đoạn. Hỗ trợ: $...$, $$...$$, \(...\), \[...\],
 * \begin{tikzpicture}...\end{tikzpicture}. Dấu \$ là ký tự đô la thường.
 */
export function splitContent(src: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  const tikzMatches = [...src.matchAll(TIKZ_RE)];
  for (const m of tikzMatches) {
    const start = m.index ?? 0;
    if (start > last) out.push(...splitMath(src.slice(last, start)));
    out.push({ kind: 'tikz', code: m[0], hash: tikzHash(m[0]) });
    last = start + m[0].length;
  }
  if (last < src.length) out.push(...splitMath(src.slice(last)));
  return mergeText(out);
}

function splitMath(src: string): Segment[] {
  const out: Segment[] = [];
  let buf = '';
  let i = 0;
  const flush = () => {
    if (buf) out.push({ kind: 'text', value: buf });
    buf = '';
  };
  while (i < src.length) {
    const c = src[i];
    // "\\" là xuống dòng LaTeX: giữ nguyên cả hai ký tự, không coi ký tự thứ hai là escape
    if (c === '\\' && src[i + 1] === '\\') {
      buf += '\\\\';
      i += 2;
      continue;
    }
    if (c === '\\' && src[i + 1] === '$') {
      buf += '$';
      i += 2;
      continue;
    }
    const tryDelim = (open: string, close: string, display: boolean): boolean => {
      if (!src.startsWith(open, i)) return false;
      const end = findClose(src, i + open.length, close);
      if (end < 0) return false;
      flush();
      out.push({ kind: 'math', display, value: src.slice(i + open.length, end).trim() });
      i = end + close.length;
      return true;
    };
    if (tryDelim('$$', '$$', true) || tryDelim('\\[', '\\]', true) || tryDelim('\\(', '\\)', false)) continue;
    if (c === '$' && tryDelim('$', '$', false)) continue;
    buf += c;
    i++;
  }
  flush();
  return out;
}

/** Tìm vị trí đóng, bỏ qua \$ (đô la escape). */
export function findClose(src: string, from: number, close: string): number {
  let j = from;
  while (j < src.length) {
    if (src[j] === '\\' && src[j + 1] === '\\') {
      j += 2;
      continue;
    }
    if (src[j] === '\\' && src[j + 1] === '$' && close.startsWith('$')) {
      j += 2;
      continue;
    }
    if (src.startsWith(close, j)) return j;
    j++;
  }
  return -1;
}

function mergeText(segs: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segs) {
    const prev = out[out.length - 1];
    if (s.kind === 'text' && prev && prev.kind === 'text') prev.value += s.value;
    else out.push({ ...s });
  }
  return out;
}

/** Tất cả mã TikZ (kèm hash) trong một câu hỏi: nội dung, phương án, lời giải. */
export function collectTikz(texts: string[]): { hash: string; code: string }[] {
  const seen = new Map<string, string>();
  for (const t of texts) for (const m of t.matchAll(TIKZ_RE)) seen.set(tikzHash(m[0]), m[0]);
  return [...seen].map(([hash, code]) => ({ hash, code }));
}

/** Văn bản thuần để tìm kiếm (bỏ lệnh LaTeX, giữ chữ). */
export function toPlainText(src: string): string {
  return src
    .replace(TIKZ_RE, ' ')
    .replace(/\\(textbf|textit|emph|underline|text|mathrm)\{([^{}]*)\}/g, '$2')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}$\\^_&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------- Đọc nhóm {...} cân bằng ngoặc ----------

/** Đọc một nhóm {...} bắt đầu tại vị trí pos (bỏ qua khoảng trắng/xuống dòng trước đó). */
export function readGroup(src: string, pos: number): { body: string; end: number } | null {
  let i = pos;
  while (i < src.length && /\s/.test(src[i]!)) i++;
  if (src[i] !== '{') return null;
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    const ch = src[j];
    if (ch === '\\') {
      j++; // bỏ qua ký tự escape như \{ \}
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return { body: src.slice(i + 1, j), end: j + 1 };
    }
  }
  return null;
}

/** Bỏ qua tham số tuỳ chọn [..] nếu có. */
function skipOptional(src: string, pos: number): number {
  let i = pos;
  while (i < src.length && /[ \t]/.test(src[i]!)) i++;
  if (src[i] !== '[') return pos;
  const end = src.indexOf(']', i);
  return end < 0 ? pos : end + 1;
}

/** Đọc n nhóm liên tiếp sau lệnh. */
function readGroups(src: string, pos: number, n: number): { groups: string[]; end: number } | null {
  const groups: string[] = [];
  let p = skipOptional(src, pos);
  for (let k = 0; k < n; k++) {
    const g = readGroup(src, p);
    if (!g) return null;
    groups.push(g.body);
    p = g.end;
  }
  return { groups, end: p };
}

// ---------- Parser ex_test ----------

export interface ParsedQuestion {
  input: QuestionInput;
  /** Cảnh báo không chặn (vd: thiếu lời giải) */
  warnings: string[];
}

export interface ParseError {
  index: number; // thứ tự câu (bắt đầu từ 1)
  message: string;
  snippet: string;
}

export interface ParseResult {
  questions: ParsedQuestion[];
  errors: ParseError[];
}

const TRUE_RE = /^\s*\\True\b\s*/;

function stripTrue(s: string): { text: string; isTrue: boolean } {
  return TRUE_RE.test(s) ? { text: s.replace(TRUE_RE, '').trim(), isTrue: true } : { text: s.trim(), isTrue: false };
}

/** Tìm lệnh \name tại vị trí bất kỳ (không khớp \choiceTF khi tìm \choice). */
function findCommand(src: string, name: string): number {
  const re = new RegExp('\\\\' + name + '(?![a-zA-Z])', 'g');
  const m = re.exec(src);
  return m ? m.index : -1;
}

export interface ParseDefaults {
  topic?: string;
  subtopic?: string;
  level?: Level;
  tags?: string[];
}

/** Đọc mức độ/chủ đề từ tham số tuỳ chọn \begin{ex}%[2D1Y3-2] hoặc %[Mức độ: 3] — chỉ hỗ trợ đơn giản. */
function readMeta(header: string, defaults: ParseDefaults): { topic: string; subtopic: string; level: Level } {
  let level: Level = defaults.level ?? 2;
  const lv = header.match(/(?:muc\s*do|mức\s*độ|level)\s*[:=]?\s*([1-4])/i);
  if (lv) level = Number(lv[1]) as Level;
  // Mã ID kiểu 2D1Y3-2: ký tự thứ 4 (Y/B/H/K? tuỳ quy ước) -> bỏ qua; chữ số sau dấu '-' là mức độ
  const id = header.match(/\[\s*\d[A-Z]\d[A-Z]\d+-(\d)\s*\]/);
  if (id && !lv) level = Math.min(4, Math.max(1, Number(id[1]))) as Level;
  const tp = header.match(/(?:chu\s*de|chủ\s*đề|topic)\s*[:=]\s*([^\]\n%]+)/i);
  const st = header.match(/(?:dang\s*bai|dạng\s*bài|dang|dạng|subtopic)\s*[:=]\s*([^\]\n%]+)/i);
  return { topic: tp ? tp[1]!.trim() : defaults.topic ?? '', subtopic: st ? st[1]!.trim() : defaults.subtopic ?? '', level };
}

export function parseExTest(src: string, defaults: ParseDefaults = {}): ParseResult {
  const questions: ParsedQuestion[] = [];
  const errors: ParseError[] = [];
  // Phần đầu chỉ gồm chú thích %... hoặc tham số [...] ngay sau \begin{ex};
  // nội dung viết cùng dòng với \begin{ex} vẫn thuộc thân câu hỏi.
  const re = /\\begin\{ex\}((?:[ \t]*%[^\n]*|[ \t]*\[[^\]\n]*\])*)([\s\S]*?)\\end\{ex\}/g;
  let idx = 0;
  for (const m of src.matchAll(re)) {
    idx++;
    const header = m[1] ?? '';
    const body = m[2] ?? '';
    const snippet = body.trim().slice(0, 80);
    try {
      const q = parseOne(header, body, defaults);
      questions.push(q);
    } catch (e) {
      errors.push({ index: idx, message: (e as Error).message, snippet });
    }
  }
  if (idx === 0 && src.trim()) {
    errors.push({ index: 0, message: t('Không tìm thấy khối \\begin{ex} ... \\end{ex} nào.'), snippet: src.trim().slice(0, 80) });
  }
  return { questions, errors };
}

function parseOne(header: string, rawBody: string, defaults: ParseDefaults): ParsedQuestion {
  const warnings: string[] = [];
  const meta = readMeta(header, defaults);
  let body = rawBody;

  // Lời giải
  let solution = '';
  const solPos = findCommand(body, 'loigiai');
  if (solPos >= 0) {
    const g = readGroup(body, solPos + '\\loigiai'.length);
    if (!g) throw new Error(t('\\loigiai thiếu dấu ngoặc {}.'));
    solution = g.body.trim();
    body = body.slice(0, solPos) + body.slice(g.end);
  } else warnings.push(t('Chưa có lời giải.'));

  let type: QuestionType;
  let options: string[] = [];
  let answer: AnswerKey;
  let content: string;

  const tfPos = findCommand(body, 'choiceTF');
  const mcPos = findCommand(body, 'choice');
  const saPos = findCommand(body, 'shortans');

  if (tfPos >= 0) {
    type = 'tf';
    const r = readGroups(body, tfPos + '\\choiceTF'.length, 4);
    if (!r) throw new Error(t('\\choiceTF cần đúng 4 mệnh đề {..}{..}{..}{..}.'));
    const parsed = r.groups.map(stripTrue);
    options = parsed.map((p) => p.text);
    answer = { type: 'tf', value: [parsed[0]!.isTrue, parsed[1]!.isTrue, parsed[2]!.isTrue, parsed[3]!.isTrue] };
    content = body.slice(0, tfPos) + body.slice(r.end);
  } else if (mcPos >= 0) {
    type = 'mcq';
    const r = readGroups(body, mcPos + '\\choice'.length, 4);
    if (!r) throw new Error(t('\\choice cần đúng 4 phương án {..}{..}{..}{..}.'));
    const parsed = r.groups.map(stripTrue);
    const trueIdx = parsed.map((p, i) => (p.isTrue ? i : -1)).filter((i) => i >= 0);
    if (trueIdx.length !== 1) throw new Error(t('Câu trắc nghiệm phải có đúng 1 phương án \\True (đang có {0}).', trueIdx.length));
    options = parsed.map((p) => p.text);
    answer = { type: 'mcq', value: (['A', 'B', 'C', 'D'] as Choice[])[trueIdx[0]!]! };
    content = body.slice(0, mcPos) + body.slice(r.end);
  } else if (saPos >= 0) {
    type = 'short';
    const r = readGroups(body, saPos + '\\shortans'.length, 1);
    if (!r) throw new Error(t('\\shortans thiếu đáp án {..}.'));
    const val = normalizeShort(r.groups[0]!.replace(/\$/g, ''));
    if (!isValidShortAnswer(val)) throw new Error(t('Đáp án trả lời ngắn "{0}" không điền được vào 4 ô (chỉ gồm số, dấu "-" và ",").', val));
    answer = { type: 'short', value: val };
    content = body.slice(0, saPos) + body.slice(r.end);
  } else {
    throw new Error(t('Không thấy \\choice, \\choiceTF hoặc \\shortans.'));
  }

  content = content.trim();
  if (!content) throw new Error(t('Nội dung câu hỏi trống.'));

  return {
    input: {
      type,
      content,
      options,
      answer,
      solution,
      topic: meta.topic,
      subtopic: meta.subtopic,
      level: meta.level,
      tags: defaults.tags ?? [],
      figures: {},
    },
    warnings,
  };
}

/** Xuất ngược một câu ra định dạng ex_test (để sao lưu / chỉnh trong TeX). */
export function toExTest(q: Pick<QuestionInput, 'type' | 'content' | 'options' | 'answer' | 'solution'>): string {
  const lines = ['\\begin{ex}', q.content.trim()];
  if (q.answer.type === 'mcq') {
    const k = ['A', 'B', 'C', 'D'].indexOf(q.answer.value);
    lines.push('\\choice');
    q.options.forEach((o, i) => lines.push(`{${i === k ? '\\True ' : ''}${o}}`));
  } else if (q.answer.type === 'tf') {
    const v = q.answer.value;
    lines.push('\\choiceTF');
    q.options.forEach((o, i) => lines.push(`{${v[i] ? '\\True ' : ''}${o}}`));
  } else {
    lines.push(`\\shortans{${q.answer.value}}`);
  }
  if (q.solution.trim()) lines.push(`\\loigiai{${q.solution.trim()}}`);
  lines.push('\\end{ex}');
  return lines.join('\n');
}
