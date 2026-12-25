// Chuyển qua lại giữa LaTeX và mô hình phẳng cho trình soạn trực quan (chữ, công thức, hình).
// Nguyên tắc: thứ gì không hiểu thì giữ NGUYÊN VĂN (node "raw"), không bao giờ làm mất nội dung của thầy/cô.
import { TIKZ_RE, findClose, readGroup } from './latex';

export interface Marks {
  b?: boolean;
  i?: boolean;
  u?: boolean;
}
export type RichNode =
  /** Chữ thường. "\n" = xuống dòng, "\n\n" = đoạn mới, U+00A0 = khoảng trắng không ngắt */
  | ({ t: 'text'; text: string } & Marks)
  | { t: 'math'; tex: string; display: boolean }
  | { t: 'tikz'; code: string }
  /** Lệnh/môi trường LaTeX trình soạn không biết sửa trực quan (vd: itemize) */
  | { t: 'raw'; src: string };

const NBSP = '\u00a0';
const MARK_COMMANDS: Record<string, keyof Marks> = { textbf: 'b', textit: 'i', emph: 'i', underline: 'u' };
const PLAIN_COMMANDS = new Set(['text', 'textrm', 'textnormal']);
const SYMBOL_COMMANDS: Record<string, string> = { textbackslash: '\\', textasciitilde: '~', textasciicircum: '^' };
const SPACE_COMMANDS = new Set(['quad', 'qquad', 'hfill']);

// ---------- LaTeX -> node ----------

export function parseRich(src: string): RichNode[] {
  const out: RichNode[] = [];
  parseInto(out, src.replace(/\r\n?/g, '\n'), {});
  return tidy(out);
}

function parseInto(out: RichNode[], src: string, marks: Marks) {
  let buf = '';
  const flush = () => {
    if (buf) out.push({ t: 'text', text: buf, ...marks });
    buf = '';
  };
  let i = 0;
  const math = (open: string, close: string, display: boolean): boolean => {
    if (!src.startsWith(open, i)) return false;
    const end = findClose(src, i + open.length, close);
    if (end < 0) return false;
    flush();
    const tex = src.slice(i + open.length, end).trim();
    if (tex) out.push({ t: 'math', tex, display });
    i = end + close.length;
    return true;
  };
  while (i < src.length) {
    const c = src[i]!;
    if (c === '$') {
      if (math('$$', '$$', true) || math('$', '$', false)) continue;
      buf += '$';
      i++;
      continue;
    }
    if (c === '~' || c === NBSP) {
      buf += NBSP;
      i++;
      continue;
    }
    if (/\s/.test(c)) {
      const ws = /^[^\S\u00a0]+/.exec(src.slice(i))![0];
      buf += /\n[^\S\n]*\n/.test(ws) ? '\n\n' : ' ';
      i += ws.length;
      continue;
    }
    if (c !== '\\') {
      buf += c;
      i++;
      continue;
    }
    // ----- Lệnh bắt đầu bằng "\" -----
    const next = src[i + 1] ?? '';
    if (next === '\\') {
      const br = /^\\\\(?:\[[^\]\n]*\])?\s*/.exec(src.slice(i))![0];
      buf = buf.replace(/ +$/, '') + (/\n[^\S\n]*\n/.test(br) ? '\n\n' : '\n');
      i += br.length;
      continue;
    }
    if (math('\\[', '\\]', true) || math('\\(', '\\)', false)) continue;
    if (next && '%&_#{}$'.includes(next)) {
      buf += next;
      i += 2;
      continue;
    }
    if (next && ',; '.includes(next)) {
      buf += NBSP;
      i += 2;
      continue;
    }
    if (next === '!') {
      i += 2;
      continue;
    }
    const name = /^\\([a-zA-Z]+)\*?/.exec(src.slice(i));
    if (!name) {
      buf += '\\';
      i++;
      continue;
    }
    const cmd = name[1]!;
    const after = i + name[0].length;
    if (cmd in SYMBOL_COMMANDS) {
      buf += SYMBOL_COMMANDS[cmd];
      i = after + (src.startsWith('{}', after) ? 2 : src[after] === ' ' ? 1 : 0);
      continue;
    }
    if (SPACE_COMMANDS.has(cmd)) {
      buf += NBSP;
      i = after + /^\s*/.exec(src.slice(after))![0].length;
      continue;
    }
    if (cmd in MARK_COMMANDS || PLAIN_COMMANDS.has(cmd)) {
      const g = readGroup(src, after);
      if (g) {
        flush();
        parseInto(out, g.body, cmd in MARK_COMMANDS ? { ...marks, [MARK_COMMANDS[cmd]!]: true } : marks);
        i = g.end;
        continue;
      }
    }
    flush();
    if (cmd === 'begin') {
      const tikz = new RegExp(TIKZ_RE.source, 'y');
      tikz.lastIndex = i;
      const m = tikz.exec(src);
      if (m) {
        out.push({ t: 'tikz', code: m[0] });
        i += m[0].length;
        continue;
      }
      const end = environmentEnd(src, i);
      if (end > 0) {
        out.push({ t: 'raw', src: src.slice(i, end) });
        i = end;
        continue;
      }
    }
    // Lệnh lạ: giữ nguyên cùng mọi tham số [..] {..} dính liền
    let end = after;
    for (;;) {
      if (src[end] === '[') {
        const close = src.indexOf(']', end);
        if (close < 0) break;
        end = close + 1;
      } else if (src[end] === '{') {
        const g = readGroup(src, end);
        if (!g) break;
        end = g.end;
      } else break;
    }
    out.push({ t: 'raw', src: src.slice(i, end) });
    i = end;
  }
  flush();
}

/** Vị trí ngay sau \end{...} khớp với \begin{...} tại `pos` (tính cả lồng nhau); -1 nếu thiếu. */
function environmentEnd(src: string, pos: number): number {
  const re = /\\(begin|end)\{[^}]*\}/g;
  re.lastIndex = pos;
  let depth = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    depth += m[1] === 'begin' ? 1 : -1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

const isBlock = (n: RichNode | undefined) => !!n && (n.t === 'tikz' || (n.t === 'math' && n.display) || (n.t === 'raw' && n.src.startsWith('\\begin')));
const sameMarks = (a: Marks, b: Marks) => !!a.b === !!b.b && !!a.i === !!b.i && !!a.u === !!b.u;

/** Gộp đoạn chữ cùng định dạng, bỏ khoảng trắng thừa ở đầu/cuối và quanh khối riêng dòng. */
function tidy(nodes: RichNode[]): RichNode[] {
  const merged: RichNode[] = [];
  for (const n of nodes) {
    const prev = merged[merged.length - 1];
    if (n.t === 'text' && prev?.t === 'text' && sameMarks(n, prev)) prev.text += n.text;
    else merged.push({ ...n });
  }
  merged.forEach((n, k) => {
    if (n.t !== 'text') return;
    n.text = n.text.replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ');
    if (k === 0 || isBlock(merged[k - 1])) n.text = n.text.replace(/^[ \n]+/, '');
    if (k === merged.length - 1 || isBlock(merged[k + 1])) n.text = n.text.replace(/[ \n]+$/, '');
  });
  return merged.filter((n) => n.t !== 'text' || n.text !== '');
}

// ---------- node -> LaTeX ----------

const ESCAPES: Record<string, string> = { '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}', [NBSP]: '~' };
const escapeText = (s: string) => s.replace(/[\\~^\u00a0%$#_&{}]/g, (c) => ESCAPES[c] ?? '\\' + c);

/**
 * Bọc \textbf{..} quanh từng mẩu chữ thuần. Bộ hiển thị chỉ hiểu định dạng không chứa ngoặc nhọn,
 * nên ký tự cần ngoặc khi escape ({ } \ ~ ^) và chỗ xuống dòng nằm ngoài lệnh định dạng.
 */
function markText(text: string, m: Marks): string {
  const cmds = [m.b && '\\textbf', m.i && '\\textit', m.u && '\\underline'].filter(Boolean) as string[];
  if (!cmds.length) return escapeText(text);
  return text
    .split(/([{}\\~^\n]+)/)
    .map((part, k) => {
      if (k % 2 || !part.trim()) return escapeText(part);
      const [, lead, core, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(part)!;
      return escapeText(lead!) + cmds.reduceRight((s, c) => `${c}{${s}}`, escapeText(core!)) + escapeText(tail!);
    })
    .join('');
}

export function serializeRich(nodes: RichNode[]): string {
  const list = tidy(nodes.filter((n) => n.t !== 'math' || n.tex.trim()));
  let out = '';
  list.forEach((n, k) => {
    const prev = list[k - 1];
    if (n.t === 'text') {
      if (prev?.t === 'raw' && /\\[a-zA-Z]+$/.test(prev.src) && /^[a-zA-Z]/.test(n.text)) out += ' ';
      out += markText(n.text, n)
        .replace(/\n\n/g, '\u0001')
        .replace(/\n/g, '\\\\\n')
        .replace(/\u0001/g, '\n\n');
      return;
    }
    if (isBlock(n) && out && !out.endsWith('\n')) out += '\n';
    if (n.t === 'math') {
      // "\" lẻ ở cuối sẽ nuốt mất dấu $ đóng
      const tex = n.tex.trim().replace(/(^|[^\\])((?:\\\\)*)\\$/, '$1$2');
      if (!n.display && prev?.t === 'math' && !prev.display) out += ' '; // tránh $a$$b$
      out += n.display ? `$$${tex}$$` : `$${tex}$`;
    } else out += n.t === 'tikz' ? n.code : n.src;
    if (isBlock(n) && k < list.length - 1) out += '\n';
  });
  return out;
}

/** Đổi cú pháp riêng của MathLive (ô gõ công thức) về LaTeX thường mà KaTeX và TeX đều hiểu. */
export function normalizeMathLive(tex: string): string {
  return tex
    .replace(/\\mleft(?![a-zA-Z])/g, '\\left')
    .replace(/\\mright(?![a-zA-Z])/g, '\\right')
    .replace(/\\differentialD(?![a-zA-Z])/g, '\\mathrm{d}')
    .replace(/\\exponentialE(?![a-zA-Z])/g, 'e')
    .replace(/\\imaginaryI(?![a-zA-Z])/g, 'i')
    .replace(/\\placeholder(?:\[[^\]]*\])?\{([^{}]*)\}/g, '$1')
    .trim();
}
