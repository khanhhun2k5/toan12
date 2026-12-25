// Hộp thoại sửa công thức như trên máy tính bỏ túi: bấm mẫu, gõ trực tiếp vào phân số, căn, tích phân...
// MathLive khá nặng nên chỉ tải khi mở hộp thoại lần đầu.
import { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import type { MathfieldElement } from 'mathlive';
import { normalizeMathLive, t } from '@toan12/shared';
import { Button, ErrorState, Segmented, TextArea } from '../../components/ui';
import { Dialog } from '../../components/Dialog';

export interface FormulaValue {
  tex: string;
  display: boolean;
}

let loading: Promise<typeof MathfieldElement> | null = null;
/** Font lấy từ bản build của trang (không gọi CDN), tắt âm thanh, dấu phẩy thập phân kiểu Việt Nam. */
function loadMathLive() {
  loading ??= Promise.all([import('mathlive'), import('mathlive/fonts.css')])
    .then(([m]) => {
      m.MathfieldElement.fontsDirectory = null;
      m.MathfieldElement.soundsDirectory = null;
      m.MathfieldElement.decimalSeparator = ',';
      return m.MathfieldElement;
    })
    .catch((e: unknown) => {
      loading = null; // lỗi mạng: lần mở sau thử lại
      throw e;
    });
  return loading;
}

/** `insert`: mẫu chèn vào ô gõ (#@ = phần đang chọn, #? = ô trống). `show`: hình trên nút. */
const PALETTE: { group: string; items: { label: string; show: string; insert: string }[] }[] = [
  {
    group: t('Hay dùng'),
    items: [
      { label: t('Phân số'), show: '\\frac{a}{b}', insert: '\\frac{#@}{#?}' },
      { label: t('Luỹ thừa'), show: 'x^{n}', insert: '#@^{#?}' },
      { label: t('Chỉ số dưới'), show: 'x_{n}', insert: '#@_{#?}' },
      { label: t('Căn bậc hai'), show: '\\sqrt{x}', insert: '\\sqrt{#0}' },
      { label: t('Căn bậc n'), show: '\\sqrt[n]{x}', insert: '\\sqrt[#?]{#0}' },
      { label: t('Trị tuyệt đối'), show: '|x|', insert: '\\left|#0\\right|' },
      { label: t('Ngoặc tròn'), show: '(x)', insert: '\\left(#0\\right)' },
      { label: t('Ngoặc vuông'), show: '[a;b]', insert: '\\left[#0\\right]' },
      { label: t('Hệ phương trình'), show: '\\begin{cases}x\\\\y\\end{cases}', insert: '\\begin{cases}#?\\\\#?\\end{cases}' },
    ],
  },
  {
    group: t('Giải tích'),
    items: [
      { label: t('Đạo hàm'), show: "f'(x)", insert: "f'(x)" },
      { label: t('Nguyên hàm'), show: '\\int f\\,\\mathrm{d}x', insert: '\\int #?\\,\\mathrm{d}x' },
      { label: t('Tích phân'), show: '\\int_a^b', insert: '\\int_{#?}^{#?}#?\\,\\mathrm{d}x' },
      { label: t('Giới hạn'), show: '\\lim_{x\\to a}', insert: '\\lim_{x\\to #?}#?' },
      { label: t('Tổng'), show: '\\sum_{i=1}^{n}', insert: '\\sum_{#?}^{#?}#?' },
      { label: t('Lôgarit'), show: '\\log_a b', insert: '\\log_{#?}#?' },
      { label: t('Lôgarit tự nhiên'), show: '\\ln x', insert: '\\ln #?' },
      { label: t('Số e mũ'), show: 'e^{x}', insert: 'e^{#?}' },
      { label: t('Vô cực'), show: '\\infty', insert: '\\infty' },
    ],
  },
  {
    group: t('Hình học và ký hiệu'),
    items: [
      { label: t('Vectơ'), show: '\\overrightarrow{AB}', insert: '\\overrightarrow{#0}' },
      { label: t('Góc'), show: '\\widehat{ABC}', insert: '\\widehat{#0}' },
      { label: t('Độ'), show: '90^\\circ', insert: '^\\circ' },
      { label: t('Vuông góc'), show: '\\perp', insert: '\\perp ' },
      { label: t('Song song'), show: '\\parallel', insert: '\\parallel ' },
      { label: t('Số pi'), show: '\\pi', insert: '\\pi ' },
      { label: t('Tập số thực'), show: '\\mathbb{R}', insert: '\\mathbb{R}' },
      { label: t('Thuộc'), show: '\\in', insert: '\\in ' },
      { label: t('Nhỏ hơn hoặc bằng'), show: '\\le', insert: '\\le ' },
      { label: t('Lớn hơn hoặc bằng'), show: '\\ge', insert: '\\ge ' },
      { label: t('Khác'), show: '\\ne', insert: '\\ne ' },
      { label: t('Suy ra'), show: '\\Rightarrow', insert: '\\Rightarrow ' },
      { label: t('Tương đương'), show: '\\Leftrightarrow', insert: '\\Leftrightarrow ' },
      { label: t('Cộng trừ'), show: '\\pm', insert: '\\pm ' },
    ],
  },
];
const paletteHtml = new Map(PALETTE.flatMap((g) => g.items).map((it) => [it.show, katex.renderToString(it.show, { throwOnError: false })]));

/** Công thức có hiển thị được cho học sinh không? Trả về HTML hoặc null nếu lỗi cú pháp. */
function tryRender(tex: string, display: boolean): string | null {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', trust: false });
  } catch {
    return null;
  }
}

export function FormulaDialog({ value, isNew, onClose, onSave, onDelete }: { value: FormulaValue | null; isNew: boolean; onClose: () => void; onSave: (v: FormulaValue) => void; onDelete: () => void }) {
  if (!value) return null;
  return <Inner value={value} isNew={isNew} onClose={onClose} onSave={onSave} onDelete={onDelete} />;
}

function Inner({ value, isNew, onClose, onSave, onDelete }: { value: FormulaValue; isNew: boolean; onClose: () => void; onSave: (v: FormulaValue) => void; onDelete: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  // Chưa sửa gì thì tex giữ đúng mã gốc, không để MathLive viết lại công thức của thầy/cô
  const [tex, setTex] = useState(value.tex);
  const [display, setDisplay] = useState(value.display);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tryNo, setTryNo] = useState(0);
  const saveRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    let mf: MathfieldElement | null = null;
    let alive = true;
    setState('loading');
    loadMathLive().then(
      (Ctor) => {
        if (!alive || !host.current) return;
        mf = new Ctor();
        mf.setAttribute('aria-label', t('Ô gõ công thức'));
        mf.className = 'formula-field';
        host.current.append(mf);
        mf.smartFence = true;
        // Bàn phím ảo phải nằm trong <dialog>, nếu không sẽ bị lớp phủ che mất
        window.mathVirtualKeyboard.container = host.current.closest('dialog') ?? document.body;
        mf.setValue(tex, { silenceNotifications: true });
        mf.addEventListener('input', () => setTex(normalizeMathLive(mf!.getValue('latex'))));
        mf.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            saveRef.current();
          }
        });
        field.current = mf;
        setState('ready');
        requestAnimationFrame(() => mf?.focus());
      },
      () => alive && setState('error'),
    );
    return () => {
      alive = false;
      field.current = null;
      if (window.mathVirtualKeyboard) {
        window.mathVirtualKeyboard.hide();
        window.mathVirtualKeyboard.container = document.body;
      }
      mf?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tryNo]);

  const html = useMemo(() => (tex.trim() ? tryRender(tex, display) : ''), [tex, display]);
  const ok = !!tex.trim() && html !== null;
  saveRef.current = () => {
    if (ok) onSave({ tex: tex.trim(), display });
  };
  const insert = (tpl: string) => {
    const mf = field.current;
    if (!mf) return;
    mf.focus();
    mf.insert(tpl, { selectionMode: 'placeholder', format: 'latex' });
    setTex(normalizeMathLive(mf.getValue('latex')));
  };

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={isNew ? t('Chèn công thức') : t('Sửa công thức')}
      footer={
        <>
          {!isNew && (
            <Button variant="ghost" className="mr-auto text-bad" onClick={onDelete}>
              {t('Xoá công thức')}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => saveRef.current()} disabled={!ok}>
            {isNew ? t('Chèn') : t('Xong')}
          </Button>
        </>
      }
    >
      {state === 'error' && <ErrorState message={t('Không tải được bộ gõ công thức. Kiểm tra mạng rồi thử lại, hoặc sửa mã LaTeX bên dưới.')} onRetry={() => setTryNo((n) => n + 1)} />}
      {state === 'loading' && <p role="status" className="text-muted">{t('Đang mở bộ gõ công thức...')}</p>}
      <div ref={host} />
      <div className="grid gap-3">
        {PALETTE.map((g) => (
          <div key={g.group} role="group" aria-label={g.group}>
            <p className="mb-1.5 text-sm font-medium text-muted">{g.group}</p>
            <div className="flex flex-wrap gap-1.5">
              {g.items.map((it) => (
                <button
                  key={it.label}
                  type="button"
                  aria-label={it.label}
                  title={it.label}
                  disabled={state !== 'ready'}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insert(it.insert)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-control bg-surface px-2.5 text-sm transition hover:bg-primary-soft disabled:opacity-50"
                  dangerouslySetInnerHTML={{ __html: paletteHtml.get(it.show) ?? '' }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <Segmented
        label={t('Vị trí công thức')}
        value={display ? 'block' : 'inline'}
        onChange={(v) => setDisplay(v === 'block')}
        options={[
          { value: 'inline', label: t('Trong dòng chữ') },
          { value: 'block', label: t('Riêng một dòng') },
        ]}
      />
      <div className="rounded-xl bg-bg p-3">
        <p className="mb-1 text-sm font-medium text-muted">{t('Học sinh sẽ thấy')}</p>
        {html === null ? (
          <p role="alert" className="text-sm text-bad">{t('Công thức chưa hoàn chỉnh, thầy/cô kiểm tra lại ô còn trống hoặc dấu ngoặc.')}</p>
        ) : html ? (
          <div className="math-content overflow-x-auto text-lg" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <p className="text-muted">{t('Chưa có công thức.')}</p>
        )}
      </div>
      <details>
        <summary className="cursor-pointer py-1 text-sm font-medium text-muted">{t('Xem hoặc sửa mã LaTeX của công thức')}</summary>
        <TextArea
          aria-label={t('Mã LaTeX của công thức')}
          rows={2}
          value={tex}
          onChange={(e) => {
            setTex(e.target.value);
            field.current?.setValue(e.target.value, { silenceNotifications: true });
          }}
          className="mt-1 font-mono !text-sm"
          spellCheck={false}
        />
      </details>
    </Dialog>
  );
}
