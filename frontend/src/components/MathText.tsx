// Hiển thị nội dung LaTeX của câu hỏi: chữ + công thức (KaTeX) + hình TikZ (SVG đã làm sạch).
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import DOMPurify from 'dompurify';
import { splitContent, t, type FigureMap } from '@toan12/shared';
import { cx } from './ui';
import { ensureTikzFonts } from '../lib/tikz';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Đổi các lệnh LaTeX văn bản đơn giản sang HTML. `state` giữ ngăn xếp danh sách giữa các đoạn. */
interface ListState {
  stack: { tag: 'ul' | 'ol'; li: boolean }[];
}

function textToHtml(raw: string, st: ListState): string {
  let s = escapeHtml(raw);
  // Định dạng chữ (lặp vài lần để xử lý lồng nhau)
  for (let k = 0; k < 3; k++) {
    s = s
      .replace(/\\textbf\{([^{}]*)\}/g, '<strong>$1</strong>')
      .replace(/\\(?:textit|emph)\{([^{}]*)\}/g, '<em>$1</em>')
      .replace(/\\underline\{([^{}]*)\}/g, '<u>$1</u>')
      .replace(/\\text(?:rm|normal)?\{([^{}]*)\}/g, '$1');
  }
  s = s
    .replace(/\\\\(?:\[[^\]]*\])?/g, '<br>')
    .replace(/\\textbackslash(?:\{\})?/g, '&#92;')
    .replace(/\\textasciitilde(?:\{\})?/g, '&#126;')
    .replace(/\\textasciicircum(?:\{\})?/g, '&#94;')
    .replace(/\\(?:quad|qquad|hfill|,|;|!)/g, ' ')
    .replace(/\\%/g, '%')
    .replace(/\\&amp;/g, '&amp;')
    .replace(/\\_/g, '_')
    .replace(/\\#/g, '#')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/~/g, '&nbsp;');
  // Danh sách
  s = s.replace(/\\(begin|end)\{(itemize|enumerate)\}|\\item\b(?:\[[^\]]*\])?/g, (m, be: string | undefined, kind: string | undefined) => {
    if (be === 'begin') {
      const tag = kind === 'enumerate' ? 'ol' : 'ul';
      st.stack.push({ tag, li: false });
      return `<${tag}>`;
    }
    if (be === 'end') {
      const top = st.stack.pop();
      if (!top) return '';
      return (top.li ? '</li>' : '') + `</${top.tag}>`;
    }
    const top = st.stack[st.stack.length - 1];
    if (!top) return '';
    const close = top.li ? '</li>' : '';
    top.li = true;
    return close + '<li>';
  });
  // Dòng trống: đoạn mới (ngoài danh sách); xuống dòng đơn: khoảng trắng
  if (st.stack.length === 0) {
    s = s.replace(/\n[ \t]*\n+/g, '</div><div class="para">');
  } else {
    s = s.replace(/\n[ \t]*\n+/g, ' ');
  }
  return s.replace(/\n/g, ' ');
}

/** Bộ dựng công thức; `id` phân biệt kết quả trong cache */
export interface MathEngine {
  id: string;
  render: (value: string, display: boolean) => string;
}
const KATEX: MathEngine = {
  id: 'katex',
  render: (value, display) => katex.renderToString(value, { displayMode: display, throwOnError: false, trust: false, strict: 'ignore' }),
};
/** Bản in đề thay bộ dựng để đổi font công thức; nơi khác luôn dùng KaTeX */
export const MathEngineContext = createContext<MathEngine>(KATEX);
export { KATEX as defaultMathEngine };

export function sanitizeSvg(svg: string): string {
  return DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true } });
}

/** Dựng HTML từ nội dung LaTeX. Có cache nhỏ theo (nguồn, hình) để cuộn danh sách không render lại. */
const cache = new Map<string, string>();
export function renderContent(source: string, figures?: FigureMap, engine: MathEngine = KATEX): string {
  const figKey = figures ? Object.keys(figures).sort().map((k) => k + ':' + (figures[k]?.length ?? 0)).join(',') : '';
  const key = engine.id + '\u0000' + source + '\u0000' + figKey;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const st: ListState = { stack: [] };
  let html = '<div class="para">';
  for (const seg of splitContent(source)) {
    if (seg.kind === 'text') html += textToHtml(seg.value, st);
    else if (seg.kind === 'math') html += engine.render(seg.value, seg.display);
    else {
      const svg = figures?.[seg.hash];
      if (svg) ensureTikzFonts();
      html += svg
        ? `<span class="figure" role="img" aria-label="${t('Hình minh hoạ')}">${sanitizeSvg(svg)}</span>`
        : `<span class="figure-missing" role="note">${t('Hình chưa được render')}<code style="display:block;white-space:pre-wrap;font-family:var(--font-mono);font-size:0.75rem;max-height:8rem;overflow:auto;margin-top:0.5rem">${escapeHtml(seg.code)}</code></span>`;
    }
  }
  html += '</div>';
  if (cache.size > 400) cache.clear();
  cache.set(key, html);
  return html;
}

interface Props {
  source: string;
  figures?: FigureMap;
  className?: string;
  /** Rút gọn n dòng (dùng cho danh sách) */
  clamp?: 2 | 3;
  /** Chỉ render khi vào khung nhìn (IntersectionObserver) */
  lazy?: boolean;
  /** Cỡ chữ lớn cho chế độ trình chiếu */
  size?: 'normal' | 'large';
}

function MathTextImpl({ source, figures, className, clamp, lazy, size = 'normal' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!lazy);
  useEffect(() => {
    if (!lazy || visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lazy, visible]);

  const engine = useContext(MathEngineContext);
  const html = useMemo(() => (visible ? renderContent(source, figures, engine) : ''), [visible, source, figures, engine]);
  return (
    <div
      ref={ref}
      className={cx(
        'math-content break-words',
        size === 'large' ? 'text-2xl leading-[2.6rem]' : 'text-[17px] leading-8',
        clamp === 3 && 'line-clamp-3',
        clamp === 2 && 'line-clamp-2',
        !visible && 'min-h-16',
        className,
      )}
      // HTML do chính ta dựng: chữ đã escape, công thức qua KaTeX hoặc Temml (trust:false), SVG qua DOMPurify
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export const MathText = memo(MathTextImpl);
