import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeMathLive, parseRich, serializeRich, splitContent, toPlainText } from '../src';

const round = (s: string) => serializeRich(parseRich(s));

describe('richText', () => {
  it('tách chữ, công thức, định dạng', () => {
    expect(parseRich('Cho \\textbf{hàm số} $y=x^2$ có 5\\%.')).toEqual([
      { t: 'text', text: 'Cho ' },
      { t: 'text', text: 'hàm số', b: true },
      { t: 'text', text: ' ' },
      { t: 'math', tex: 'y=x^2', display: false },
      { t: 'text', text: ' có 5%.' },
    ]);
  });

  it('định dạng bọc công thức: chỉ bọc phần chữ để trang học sinh hiển thị được', () => {
    expect(round('\\textbf{Cho $x$ và \\{y\\}}')).toBe('\\textbf{Cho} $x$ \\textbf{và} \\{\\textbf{y}\\}');
    expect(round('\\textit{\\textbf{a b}}')).toBe('\\textbf{\\textit{a b}}');
  });

  it('xuống dòng và đoạn mới', () => {
    expect(parseRich('a\\\\ b\n\nc\nd')).toEqual([{ t: 'text', text: 'a\nb\n\nc d' }]);
    expect(round('a\\\\ b\n\nc\nd')).toBe('a\\\\\nb\n\nc d');
  });

  it('ký tự đặc biệt gõ tay được escape và đọc lại y hệt', () => {
    const text = '50% & a_b #1 {x} $5 \\ ~ ^ [k]';
    const tex = serializeRich([{ t: 'text', text }]);
    expect(parseRich(tex)).toEqual([{ t: 'text', text }]);
    expect(splitContent(tex).every((s) => s.kind === 'text')).toBe(true);
  });

  it('công thức liền nhau không dính thành $$', () => {
    const tex = serializeRich([{ t: 'math', tex: 'a', display: false }, { t: 'math', tex: 'b\\', display: false }]);
    expect(splitContent(tex).filter((s) => s.kind === 'math')).toHaveLength(2);
  });

  it('môi trường và lệnh lạ giữ nguyên văn', () => {
    const list = '\\begin{itemize}\n\\item $a$\n\\begin{enumerate}\\item b\\end{enumerate}\n\\end{itemize}';
    expect(parseRich(`x ${list} y`)[1]).toEqual({ t: 'raw', src: list });
    expect(round('Theo \\hoac[1]{a}{b} nhé')).toBe('Theo \\hoac[1]{a}{b} nhé');
    const tikz = '\\begin{tikzpicture}\n\\draw (0,0) -- (1,1); % ghi chú\n\\end{tikzpicture}';
    expect(parseRich(tikz)).toEqual([{ t: 'tikz', code: tikz }]);
    expect(round(`Hình:\n${tikz}\nHỏi?`)).toBe(`Hình:\n${tikz}\nHỏi?`);
  });

  it('đổi cú pháp MathLive về LaTeX thường', () => {
    expect(normalizeMathLive('\\mleft(\\frac{\\placeholder{}}{2}\\mright)\\differentialD x+\\exponentialE^{x}')).toBe('\\left(\\frac{}{2}\\right)\\mathrm{d} x+e^{x}');
  });

  it('mọi câu trong thư mục exams: mở rồi lưu lại không mất công thức, hình hay chữ', () => {
    const dir = join(__dirname, '../../exams');
    let n = 0;
    const flat = (s: string) => toPlainText(s.replace(/~|\\[,; ]|\\\\(\[[^\]]*\])?|\\textbackslash/g, ' ')).replace(/\s+/g, '');
    const solid = (s: string) => splitContent(s).flatMap<string | [string, boolean]>((x) => (x.kind === 'math' ? [[x.value, x.display]] : x.kind === 'tikz' ? [x.hash] : []));
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.web.json'))) {
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as unknown;
      const qs = (Array.isArray(data) ? data : ((data as { questions?: unknown[] }).questions ?? [])) as { content: string; options?: string[]; solution?: string }[];
      for (const q of qs)
        for (const src of [q.content, ...(q.options ?? []), q.solution ?? '']) {
          const once = round(src);
          expect(round(once)).toBe(once);
          expect(solid(once)).toEqual(solid(src));
          expect(flat(once)).toBe(flat(src));
          n++;
        }
    }
    expect(n).toBeGreaterThan(50);
  });
});
