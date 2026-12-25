// Lõi bộ sinh câu hỏi: số ngẫu nhiên có hạt giống, viết số và biểu thức kiểu Việt Nam, dựng ba dạng câu.
// Mỗi khuôn tự chọn số, tính đáp án bằng công thức; khuôn nào kiểm được bằng cách tính khác thì trả thêm `ok`.
import { isValidShortAnswer } from '../grading';
import type { AnswerKey, Choice, Level, QuestionType } from '../types';

/** Bộ số không dùng được (phương án trùng, đáp án quá 4 ô...): chọn số khác */
export class Retry extends Error {}
export const retryIf = (bad: boolean) => {
  if (bad) throw new Retry('retry');
};

export interface Rng {
  /** Số nguyên trong [a; b] */
  int(a: number, b: number): number;
  /** Số nguyên khác 0 trong [a; b] */
  nz(a: number, b: number): number;
  pick<T>(list: readonly T[]): T;
  shuffle<T>(list: readonly T[]): T[];
  /** n số nguyên đôi một khác nhau trong [a; b] */
  distinct(n: number, a: number, b: number): number[];
}
export function makeRng(seed: number): Rng {
  let s = seed >>> 0;
  // mulberry32
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a: number, b: number) => a + Math.floor(next() * (b - a + 1));
  const shuffle = <T,>(list: readonly T[]) => {
    const l = [...list];
    for (let i = l.length - 1; i > 0; i--) {
      const j = int(0, i);
      [l[i], l[j]] = [l[j]!, l[i]!];
    }
    return l;
  };
  return {
    int,
    nz: (a, b) => {
      for (;;) {
        const v = int(a, b);
        if (v) return v;
      }
    },
    pick: (list) => list[int(0, list.length - 1)]!,
    shuffle,
    distinct: (n, a, b) => shuffle(Array.from({ length: b - a + 1 }, (_, i) => a + i)).slice(0, n),
  };
}

// ---------- Viết số và biểu thức (trong công thức) ----------
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const round = (v: number, d: number) => Math.round((v + Math.sign(v) * 1e-9) * 10 ** d) / 10 ** d;
/** 1234,5 -> "1\,234{,}5" */
export const num = (v: number, d = 6): string => {
  const [i, f] = String(Math.abs(round(v, d))).split('.');
  const whole = i!.length > 4 ? i!.replace(/\B(?=(\d{3})+$)/g, '\\,') : i!;
  return (round(v, d) < 0 ? '-' : '') + whole + (f ? `{,}${f}` : '');
};
export const frac = (p: number, q: number): string => {
  const g = gcd(p, q) || 1;
  const s = p * q < 0 ? '-' : '';
  const [a, b] = [Math.abs(p / g), Math.abs(q / g)];
  return b === 1 ? s + a : `${s}\\dfrac{${a}}{${b}}`;
};
/** Bọc ngoặc số âm để đặt sau phép tính */
export const par = (v: number) => (v < 0 ? `(${num(v)})` : num(v));
/** Căn bậc hai đã rút gọn: 12 -> 2\sqrt{3} */
export const sqrt = (n: number, k = 1): string => {
  let out = k;
  let r = n;
  for (let i = Math.floor(Math.sqrt(r)); i > 1; i--)
    if (r % (i * i) === 0) {
      out *= i;
      r /= i * i;
    }
  return n === 0 ? '0' : r === 1 ? String(out) : `${out === 1 ? '' : out === -1 ? '-' : out}\\sqrt{${r}}`;
};
/** Tổng các hạng tử hệ số nhân biến: [[2,'x'],[-1,'y'],[3,'']] -> 2x-y+3 */
export const sum = (terms: [number, string][]): string => {
  let s = '';
  for (const [c, v] of terms) {
    if (!c) continue;
    const a = Math.abs(c);
    s += (c < 0 ? '-' : s ? '+' : '') + (v && a === 1 ? v : num(a) + v);
  }
  return s || '0';
};
/** Đa thức theo bậc giảm dần */
export const poly = (coef: number[], x = 'x') =>
  sum(coef.map((c, i): [number, string] => {
    const p = coef.length - 1 - i;
    return [c, p === 0 ? '' : p === 1 ? x : `${x}^{${p}}`];
  }));
/** Hệ số hữu tỉ viết trước biến: (1,3,'x^{3}') -> \dfrac{1}{3}x^{3} (không kèm dấu cộng) */
export const fterm = (p: number, q: number, v: string) => {
  const f = frac(p, q);
  return f === '1' ? v : f === '-1' ? `-${v}` : f + v;
};
/** Nối các hạng tử đã viết sẵn */
export const join = (parts: string[]) => parts.filter((p) => p && p !== '0').reduce((s, p) => s + (s && !p.startsWith('-') ? '+' : '') + p, '') || '0';
export const pt = (...v: number[]) => `(${v.map((x) => num(x)).join('; ')})`;
export const plane = (a: number, b: number, c: number, d: number) => `${sum([[a, 'x'], [b, 'y'], [c, 'z'], [d, '']])}=0`;
/** (x-a)^2, hoặc x^2 khi a = 0 */
export const sq = (v: string, a: number) => (a ? `(${sum([[1, v], [-a, '']])})^2` : `${v}^2`);
export const sphere = (c: number[], r2: number | string) => `${sq('x', c[0]!)}+${sq('y', c[1]!)}+${sq('z', c[2]!)}=${r2}`;
export const table = (head: [string, string], cols: string[], vals: (number | string)[]) =>
  `$$\\begin{array}{|c|${'c|'.repeat(cols.length)}}\\hline \\text{${head[0]}} & ${cols.join(' & ')} \\\\ \\hline \\text{${head[1]}} & ${vals.join(' & ')} \\\\ \\hline\\end{array}$$`;

// ---------- Vectơ ----------
export type V3 = [number, number, number];
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vec = (r: Rng, k = 5): V3 => [r.int(-k, k), r.int(-k, k), r.int(-k, k)];
/** Bộ ba có độ dài nguyên */
export const NICE: [V3, number][] = [[[1, 2, 2], 3], [[2, 3, 6], 7], [[1, 4, 8], 9], [[2, 6, 9], 11], [[4, 4, 7], 9], [[3, 4, 12], 13], [[2, 10, 11], 15]];
export const niceVec = (r: Rng): [V3, number] => {
  const [v, l] = r.pick(NICE);
  return [r.shuffle(v).map((x) => x * r.pick([-1, 1])) as V3, l];
};

// ---------- Tính lại bằng số để đối chiếu ----------
export const near = (a: number, b: number, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
export const deriv = (f: (x: number) => number, x: number) => (f(x - 2e-3) - 8 * f(x - 1e-3) + 8 * f(x + 1e-3) - f(x + 2e-3)) / 12e-3;
export const integral = (f: (x: number) => number, a: number, b: number, n = 400) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
};
export const scan = (f: (x: number) => number, a: number, b: number, n = 6000) => {
  const v = Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
  return { min: Math.min(...v), max: Math.max(...v) };
};

// ---------- Tổ hợp ----------
export const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
export const comb = (n: number, k: number): number => (k < 0 || k > n ? 0 : Math.round(fact(n) / fact(k) / fact(n - k)));

// ---------- Ba dạng câu ----------
export interface Made {
  content: string;
  options: string[];
  answer: AnswerKey;
  solution: string;
  /** Kết quả tính lại bằng cách khác; false là khuôn có lỗi */
  ok: boolean;
}
export interface Template {
  topic: string;
  subtopic: string;
  type: QuestionType;
  level: Level;
  make: (r: Rng) => Made;
}
const cap = (s: string) => `$${s}$`;

/** Trắc nghiệm: phương án viết không có $; phương án sai trùng hoặc bằng đáp án bị loại, thiếu thì chọn số khác */
export function mcq(r: Rng, content: string, right: string, wrong: string[], solution: string, ok = true, plain = false): Made {
  const bad = [...new Set(wrong)].filter((w) => w !== right);
  retryIf(bad.length < 3 || [right, ...bad].some((x) => /NaN|Infinity|undefined/.test(x)));
  const list = r.shuffle([right, ...r.shuffle(bad).slice(0, 3)]);
  const at = 'ABCD'[list.indexOf(right)] as Choice;
  return { content, options: plain ? list : list.map(cap), answer: { type: 'mcq', value: at }, solution: `${solution} Chọn ${at}.`, ok };
}
/** Trắc nghiệm có đáp án số nguyên hoặc phân số viết bằng `f` */
export function mcqNum(r: Rng, content: string, v: number, wrong: number[], solution: string, ok = true, f: (x: number) => string = num): Made {
  const extra = [v + 1, v - 1, v + 2, v * 2, -v, v + 3].filter((x) => x >= 0 || v < 0 || wrong.some((w) => w < 0));
  const picks = [...new Set(wrong.filter((x) => Number.isFinite(x)).map((x) => f(x)))].filter((x) => x !== f(v)).slice(0, 3);
  for (const e of extra) if (picks.length < 3 && f(e) !== f(v) && !picks.includes(f(e))) picks.push(f(e));
  return mcq(r, content, f(v), picks, solution, ok);
}

/** Một mệnh đề Đúng/Sai: câu đúng, câu sai và lời giải thích */
export type Statement = [right: string, wrong: string, why: string];
export function tf(r: Rng, content: string, list: [Statement, Statement, Statement, Statement], ok = true): Made {
  retryIf(list.some(([a, b]) => a === b));
  // Luôn có cả mệnh đề đúng và mệnh đề sai
  const count = r.pick([1, 2, 2, 3, 3]);
  const on = new Set(r.distinct(count, 0, 3));
  const value = [0, 1, 2, 3].map((i) => on.has(i)) as [boolean, boolean, boolean, boolean];
  return {
    content,
    options: list.map(([a, b], i) => (value[i] ? a : b)),
    answer: { type: 'tf', value },
    solution: list.map(([, , why], i) => `${'abcd'[i]}) ${value[i] ? 'Đúng' : 'Sai'}. ${why}`).join('\n\n'),
    ok,
  };
}

/** Trả lời ngắn. Có `d` thì đáp án làm tròn tới d chữ số thập phân (và đề phải ghi rõ, hàm tự thêm câu nhắc). */
export function short(content: string, v: number, solution: string, ok = true, d?: number): Made {
  if (d !== undefined) {
    // Tránh số nằm sát ranh giới làm tròn
    const t = Math.abs(v) * 10 ** d;
    retryIf(Math.abs(t - Math.floor(t) - 0.5) < 1e-3);
  } else retryIf(Math.abs(v - round(v, 3)) > 1e-9);
  const value = String(round(v, d ?? 3)).replace('.', ',');
  retryIf(!isValidShortAnswer(value));
  const note = d === undefined ? '' : ` (làm tròn kết quả đến hàng ${['đơn vị', 'phần mười', 'phần trăm'][d]})`;
  return { content: note ? content.replace(/([?.])\s*$/, `${note}$1`) : content, options: [], answer: { type: 'short', value }, solution: `${solution}\n\nĐáp số: $${num(round(v, d ?? 3))}$.`, ok };
}

export const topic = (name: string) => {
  const list: Template[] = [];
  const add = (subtopic: string, type: QuestionType, level: Level, make: (r: Rng) => Made) => {
    list.push({ topic: name, subtopic, type, level, make });
  };
  return { list, add };
};
