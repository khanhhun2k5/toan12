// Font chữ và font công thức cho bản in đề. Mọi font đều do website tự phục vụ, không dùng font cài trên máy.
import { useEffect, useState } from 'react';
import '@fontsource/tinos/400.css';
import '@fontsource/tinos/400-italic.css';
import '@fontsource/tinos/700.css';
import '@fontsource/tinos/700-italic.css';
import '@fontsource/arimo/400.css';
import '@fontsource/arimo/400-italic.css';
import '@fontsource/arimo/700.css';
import '@fontsource/arimo/700-italic.css';
import '../assets/print-fonts/print-fonts.css';
import type { MathEngine } from '../components/MathText';

interface FontOption {
  id: string;
  label: string;
  family: string;
}

// Tên quen thuộc cho người dùng; font thật là bản mở tương đương (xem assets/print-fonts/README.md)
export const TEXT_FONTS: FontOption[] = [
  { id: 'be-vietnam', label: 'Be Vietnam Pro (mặc định)', family: 'Be Vietnam Pro' },
  { id: 'times', label: 'Times New Roman', family: 'Tinos' },
  { id: 'latex', label: 'LaTeX (Latin Modern)', family: 'Print Latin Modern' },
  { id: 'arial', label: 'Arial', family: 'Arimo' },
  { id: 'palatino', label: 'Palatino', family: 'Print Pagella' },
  { id: 'schoolbook', label: 'Century Schoolbook', family: 'Print Schola' },
];

/** `latex` do KaTeX vẽ; các font còn lại do Temml dựng MathML với font OpenType có bảng MATH */
export const MATH_FONTS: FontOption[] = [
  { id: 'latex', label: 'LaTeX (mặc định)', family: 'KaTeX_Main' },
  { id: 'termes', label: 'Gần MTPro2, MathTime', family: 'Print Termes Math' },
  { id: 'xits', label: 'XITS Math', family: 'Print XITS Math' },
  { id: 'palatino', label: 'Palatino', family: 'Print Pagella Math' },
  { id: 'fira', label: 'Không chân (Fira Math)', family: 'Print Fira Math' },
];

const KEY = 'toan12.print-fonts';
interface Choice {
  text: string;
  math: string;
}

const pick = (list: FontOption[], id: unknown): FontOption => list.find((f) => f.id === id) ?? list[0]!;

function load(): Choice {
  let saved: Partial<Choice> = {};
  try {
    saved = (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Choice> | null) ?? {};
  } catch {
    /* dữ liệu hỏng hoặc trình duyệt chặn lưu: dùng mặc định */
  }
  return { text: pick(TEXT_FONTS, saved.text).id, math: pick(MATH_FONTS, saved.math).id };
}

async function loadTemml(): Promise<MathEngine> {
  const [{ default: temml }] = await Promise.all([import('temml'), import('temml/dist/Temml-Local.css')]);
  return {
    id: 'temml',
    render: (value, display) => temml.renderToString(value, { displayMode: display, throwOnError: false, trust: false, strict: false }),
  };
}

/** Lựa chọn font của bản in (nhớ trên trình duyệt) và bộ dựng công thức tương ứng */
export function usePrintFonts() {
  const [choice, setChoice] = useState(load);
  const [engine, setEngine] = useState<MathEngine | null>(null);
  const [failed, setFailed] = useState(false);
  const text = pick(TEXT_FONTS, choice.text);
  const math = pick(MATH_FONTS, choice.math);
  const mathml = math.id !== 'latex';

  useEffect(() => {
    if (!mathml || engine) return;
    let on = true;
    setFailed(false);
    loadTemml().then(
      (e) => on && setEngine(e),
      () => on && setFailed(true),
    );
    return () => {
      on = false;
    };
  }, [mathml, engine]);

  const set = (next: Partial<Choice>) => {
    const c = { ...choice, ...next };
    setChoice(c);
    try {
      localStorage.setItem(KEY, JSON.stringify(c));
    } catch {
      /* không lưu được thì vẫn dùng cho lần in này */
    }
  };

  return {
    text,
    math,
    set,
    engine: mathml ? engine : null,
    loading: mathml && !engine && !failed,
    failed: mathml && failed,
    style: { '--print-text': `'${text.family}', 'Be Vietnam Pro', KaTeX_Main, sans-serif`, '--print-math': `'${math.family}'` } as React.CSSProperties,
  };
}

/** Đợi font tải xong rồi mới mở hộp thoại in, tránh bản in rơi về font của máy */
export async function printWhenReady() {
  await document.fonts.ready;
  window.print();
}
