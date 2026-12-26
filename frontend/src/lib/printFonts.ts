// Font chữ và font công thức cho bản in đề. Mọi font đều do website tự phục vụ, không dùng font cài trên máy.
import { t } from '@toan12/shared';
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
import { polishMathml } from './mathmlPolish';
import { OWN_MATH_FAMILY, chooseOwnFont, restoreOwnFont } from './ownMathFont';

interface FontOption {
  id: string;
  label: string;
  family: string;
  /** Chiều cao chữ x và chữ H so với cỡ chữ: để công thức cao bằng chữ xung quanh */
  x: number;
  cap: number;
}

// Tên quen thuộc cho người dùng; font thật là bản mở tương đương (xem assets/print-fonts/README.md)
export const TEXT_FONTS: FontOption[] = [
  { id: 'be-vietnam', label: t('Be Vietnam Pro (mặc định)'), family: 'Be Vietnam Pro', x: 0.53, cap: 0.74 },
  { id: 'times', label: 'Times New Roman', family: "Print Times', 'Tinos", x: 0.448, cap: 0.662 },
  { id: 'latex', label: 'LaTeX (Latin Modern)', family: 'Print Latin Modern', x: 0.431, cap: 0.683 },
  { id: 'arial', label: 'Arial', family: "Print Arial', 'Arimo", x: 0.519, cap: 0.716 },
  { id: 'palatino', label: 'Palatino', family: 'Print Pagella', x: 0.469, cap: 0.692 },
  { id: 'schoolbook', label: 'Century Schoolbook', family: 'Print Schola', x: 0.466, cap: 0.722 },
];

/** `latex` do KaTeX vẽ; các font còn lại do Temml dựng MathML với font OpenType có bảng MATH */
export const MATH_FONTS: FontOption[] = [
  { id: 'latex', label: t('LaTeX (mặc định)'), family: 'KaTeX_Main', x: 0.431, cap: 0.683 },
  { id: 'termes', label: t('Gần MTPro2, MathTime'), family: 'Print Termes Math', x: 0.45, cap: 0.662 },
  { id: 'xits', label: 'XITS (STIX Two Math)', family: 'Print STIX Math', x: 0.473, cap: 0.656 },
  { id: 'palatino', label: 'Palatino', family: 'Print Pagella Math', x: 0.469, cap: 0.692 },
  { id: 'fira', label: t('Không chân (Fira Math)'), family: 'Print Fira Math', x: 0.527, cap: 0.689 },
];
/** Chỉ hiện với gia sư: cần tệp font có giấy phép trên máy */
const OWN_FONT: FontOption = { id: 'own', label: t('MTPro2 (tệp trên máy)'), family: OWN_MATH_FAMILY, x: 0.45, cap: 0.662 };

/** Cỡ công thức so với cỡ chữ. LaTeX giữ đúng tỉ lệ như trên website. */
const mathScale = (text: FontOption, math: FontOption) => (math.id === 'latex' ? 1.05 : Math.min(1.18, Math.max(1, (text.x / math.x + text.cap / math.cap) / 2)));

const KEY = 'toan12.print-fonts';
interface Choice {
  text: string;
  math: string;
}

const pick = (list: FontOption[], id: unknown): FontOption => list.find((f) => f.id === id) ?? list[0]!;

function load(mathFonts: FontOption[]): Choice {
  let saved: Partial<Choice> = {};
  try {
    saved = (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Choice> | null) ?? {};
  } catch {
    /* dữ liệu hỏng hoặc trình duyệt chặn lưu: dùng mặc định */
  }
  return { text: pick(TEXT_FONTS, saved.text).id, math: pick(mathFonts, saved.math).id };
}

async function loadTemml(): Promise<MathEngine> {
  const [{ default: temml }] = await Promise.all([import('temml'), import('temml/dist/Temml-Local.css')]);
  return {
    id: 'temml',
    render: (value, display) => polishMathml(temml.renderToString(value, { displayMode: display, throwOnError: false, trust: false, strict: false, wrap: 'tex' })),
  };
}

/** Lựa chọn font của bản in (nhớ trên trình duyệt) và bộ dựng công thức tương ứng */
export function usePrintFonts(allowOwn = false) {
  const mathFonts = allowOwn ? [...MATH_FONTS, OWN_FONT] : MATH_FONTS;
  const [choice, setChoice] = useState(() => load(mathFonts));
  /** undefined: đang tìm font đã lưu; null: chưa có */
  const [ownName, setOwnName] = useState<string | null | undefined>(undefined);
  const [ownError, setOwnError] = useState('');
  const [engine, setEngine] = useState<MathEngine | null>(null);
  const [failed, setFailed] = useState(false);
  const text = pick(TEXT_FONTS, choice.text);
  const math = pick(mathFonts, choice.math);
  const own = math.id === OWN_FONT.id;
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

  useEffect(() => {
    if (!own || ownName !== undefined) return;
    let on = true;
    restoreOwnFont().then(
      (name) => on && setOwnName(name),
      () => on && setOwnName(null),
    );
    return () => {
      on = false;
    };
  }, [own, ownName]);

  const chooseOwn = async (file: File) => {
    setOwnError('');
    try {
      setOwnName(await chooseOwnFont(file));
    } catch (e) {
      setOwnError((e as Error).message);
    }
  };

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
    mathFonts,
    set,
    own: own ? { name: ownName, error: ownError, choose: chooseOwn } : null,
    engine: mathml ? engine : null,
    loading: (mathml && !engine && !failed) || (own && ownName === undefined),
    failed: mathml && failed,
    style: { '--print-text': `'${text.family}', 'Be Vietnam Pro', KaTeX_Main, sans-serif`, '--print-math': `'${math.family}'`, '--print-radical': math.id === 'xits' || math.id === 'fira' ? `'Print Termes Math'` : `'${math.family}'`, '--print-math-size': `${mathScale(text, math).toFixed(3)}em` } as React.CSSProperties,
  };
}

/** Đợi font tải xong rồi mới mở hộp thoại in, tránh bản in rơi về font của máy */
export async function printWhenReady() {
  await document.fonts.ready;
  window.print();
}
