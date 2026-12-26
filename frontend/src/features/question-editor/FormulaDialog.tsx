// Hộp thoại sửa công thức như trên máy tính bỏ túi: bấm mẫu, gõ trực tiếp vào phân số, căn, tích phân...
// MathLive khá nặng nên chỉ tải khi mở hộp thoại lần đầu.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import katex from 'katex';
import type { MathfieldElement } from 'mathlive';
import { matchesSearch, normalizeMathLive, t } from '@toan12/shared';
import { ArrowRight, Braces, Clock, Code, Dice, Eye, FormulaBlock, FormulaInline, Fraction, FunctionIcon, Integral, Lightning, MagnifyingGlass, Notebook, Omega, Star, Vector, type Icon } from '../../components/icons';
import { Button, ErrorState, TextArea, TextInput, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { PALETTE, type PaletteItem } from './palette';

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

/** Gõ chữ là thành ký hiệu, thêm vào các từ có sẵn của MathLive (sqrt, pi, alpha, oo, >=...) */
const SHORTCUTS = {
  can: '\\sqrt{#?}',
  vec: '\\overrightarrow{#?}',
  goc: '\\widehat{#?}',
};

const GROUP_ICON: Record<string, Icon> = { common: Star, layout: Fraction, calculus: Integral, functions: FunctionIcon, geometry: Vector, stats: Dice, sets: Braces, greek: Omega, samples: Notebook };

/** Gõ gì ra gì, hiện ở nút tia chớp */
const KEYS: [string, string][] = [
  ['a/b', '\\frac{a}{b}'],
  ['x^2', 'x^2'],
  ['x_1', 'x_1'],
  ['can', '\\sqrt{x}'],
  ['vec', '\\overrightarrow{AB}'],
  ['goc', '\\widehat{ABC}'],
  ['int', '\\int'],
  ['oo', '\\infty'],
  ['>=', '\\ge'],
  ['!=', '\\ne'],
  ['alpha', '\\alpha'],
  ['\\varnothing', '\\varnothing'],
];

const shown = new Map<string, string>();
const showHtml = (tex: string) => {
  let html = shown.get(tex);
  if (html === undefined) shown.set(tex, (html = katex.renderToString(tex, { throwOnError: false })));
  return html;
};

const ALL = [...new Map(PALETTE.flatMap((g) => g.items).map((it) => [it.label, it])).values()];
const RECENT_KEY = 'toan12:formulas';
const RECENT_MAX = 8;
/** Mẫu vừa dùng, mới nhất trước; ghi nhớ trên trình duyệt */
function readRecent(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}
function writeRecent(list: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* localStorage bị chặn: chỉ không ghi nhớ */
  }
}

function PaletteButtons({ items, oneRow, disabled, onPick }: { items: PaletteItem[]; /** Một hàng, vuốt ngang khi dài */ oneRow?: boolean; disabled: boolean; onPick: (it: PaletteItem) => void }) {
  return (
    <div className={oneRow ? 'flex gap-1.5 overflow-x-auto [&>*]:shrink-0' : 'flex flex-wrap gap-1.5'}>
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          aria-label={it.label}
          title={it.label}
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(it)}
          className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center overflow-hidden rounded-lg border border-control bg-surface px-2.5 text-sm transition-colors hover:bg-primary-soft disabled:opacity-50"
          dangerouslySetInnerHTML={{ __html: showHtml(it.show) }}
        />
      ))}
    </div>
  );
}

/** Nút chỉ có icon; tên hiện khi rê chuột và đọc được bằng trình đọc màn hình */
function IconToggle({ icon: I, label, on, onClick, expands }: { icon: Icon; label: string; on: boolean; onClick: () => void; /** Bấm để mở phần bên dưới */ expands?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={expands ? undefined : on}
      aria-expanded={expands ? on : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx('inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors', on ? 'bg-primary-soft text-primary ring-1 ring-primary ring-inset' : 'text-muted hover:bg-primary-soft hover:text-ink')}
    >
      <I size={22} aria-hidden />
    </button>
  );
}

function Palette({ disabled, side, onInsert }: { disabled: boolean; /** Nằm cạnh ô tìm */ side: ReactNode; onInsert: (tpl: string) => void }) {
  const [tab, setTab] = useState(PALETTE[0]!.id);
  const [query, setQuery] = useState('');
  const [recent] = useState(readRecent);
  const group = PALETTE.find((g) => g.id === tab)!;
  const found = query.trim() ? ALL.filter((it) => matchesSearch(`${it.label} ${it.also ?? ''} ${it.show}`, query)) : null;
  const latest = recent.flatMap((label) => ALL.find((it) => it.label === label) ?? []);
  const pick = (it: PaletteItem) => {
    onInsert(it.insert);
    writeRecent([it.label, ...readRecent().filter((x) => x !== it.label)].slice(0, RECENT_MAX));
    // Hàng "Vừa dùng" chỉ xếp lại ở lần mở sau, để nút không nhảy chỗ khi đang bấm
  };
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="relative">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <TextInput type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('Tìm công thức, ký hiệu')} placeholder={t('Tìm: tổ hợp, tích có hướng, alpha...')} className="pl-10" />
        </div>
        {side}
      </div>
      {found ? (
        <div role="group" aria-label={t('Kết quả tìm')} className="fit:min-h-40">
          {found.length ? <PaletteButtons items={found} disabled={disabled} onPick={pick} /> : <p className="text-muted">{t('Không có mục nào. Gia sư gõ dấu \\ rồi tên lệnh LaTeX ngay trong ô công thức.')}</p>}
        </div>
      ) : (
        <>
          <div role="group" aria-label={t('Nhóm công thức')} className="flex flex-wrap items-center gap-1">
            {PALETTE.map((g) => (
              <IconToggle key={g.id} icon={GROUP_ICON[g.id] ?? Star} label={g.group} on={g.id === tab} onClick={() => setTab(g.id)} />
            ))}
          </div>
          <div role="group" aria-label={group.group} className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 fit:min-h-40">
            {tab === 'common' && latest.length > 0 && (
              <div role="group" aria-label={t('Vừa dùng')} title={t('Vừa dùng')} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b border-line pb-2">
                <Clock size={20} className="text-muted" aria-hidden />
                <PaletteButtons items={latest} oneRow disabled={disabled} onPick={pick} />
              </div>
            )}
            <PaletteButtons items={group.items} disabled={disabled} onPick={pick} />
          </div>
        </>
      )}
    </div>
  );
}

/** Công thức có hiển thị được cho học sinh không? Trả về HTML hoặc null nếu lỗi cú pháp. */
function tryRender(tex: string, display: boolean): string | null {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', trust: false });
  } catch {
    return null;
  }
}

/** Xoá hết sau khi gõ chữ (\text) thì ô vẫn kẹt ở chế độ chữ, gõ phím không ra công thức nữa: đưa về chế độ toán. */
function toMath(mf: MathfieldElement): void {
  if (mf.mode === 'text' && !mf.getValue('latex')) mf.mode = 'math';
}

export function FormulaDialog({ value, isNew, onClose, onSave, onDelete }: { value: FormulaValue | null; isNew: boolean; onClose: () => void; onSave: (v: FormulaValue) => void; onDelete: () => void }) {
  if (!value) return null;
  return <Inner value={value} isNew={isNew} onClose={onClose} onSave={onSave} onDelete={onDelete} />;
}

function Inner({ value, isNew, onClose, onSave, onDelete }: { value: FormulaValue; isNew: boolean; onClose: () => void; onSave: (v: FormulaValue) => void; onDelete: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  // Chưa sửa gì thì tex giữ đúng mã gốc, không để MathLive viết lại công thức của gia sư
  const [tex, setTex] = useState(value.tex);
  /** Còn ô trống: vẫn cho lưu, chỉ nhắc */
  const [blank, setBlank] = useState(false);
  const [display, setDisplay] = useState(value.display);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [panel, setPanel] = useState<'keys' | 'code' | null>(null);
  const [tryNo, setTryNo] = useState(0);
  const saveRef = useRef<() => void>(() => undefined);

  const read = (mf: MathfieldElement) => {
    const raw = mf.getValue('latex');
    toMath(mf);
    setBlank(/\\placeholder(\[[^\]]*\])?\{\}/.test(raw));
    setTex(normalizeMathLive(raw));
  };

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
        mf.inlineShortcuts = { ...mf.inlineShortcuts, ...SHORTCUTS };
        // Bàn phím ảo phải nằm trong <dialog>, nếu không sẽ bị lớp phủ che mất
        window.mathVirtualKeyboard.container = host.current.closest('dialog') ?? document.body;
        mf.setValue(tex, { silenceNotifications: true });
        mf.addEventListener('input', () => read(mf!));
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
    read(mf);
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
      {/* Đứng yên ở trên khi cuộn, để luôn thấy công thức đang soạn */}
      <div ref={host} className="sticky -top-4 z-10 -mx-1 -mt-1 bg-surface p-1" />
      {panel === 'keys' && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
          {KEYS.map(([keys, tex]) => (
            <li key={keys} className="inline-flex items-center gap-1.5">
              <kbd className="rounded-md border border-control bg-bg px-1.5 py-0.5 font-mono [font-variant-ligatures:none]">{keys}</kbd>
              <ArrowRight size={14} className="text-muted" aria-hidden />
              <span dangerouslySetInnerHTML={{ __html: showHtml(tex) }} />
            </li>
          ))}
        </ul>
      )}
      {panel === 'code' && (
        <TextArea
          aria-label={t('Mã LaTeX của công thức')}
          rows={2}
          value={tex}
          onChange={(e) => {
            setTex(e.target.value);
            setBlank(false);
            field.current?.setValue(e.target.value, { silenceNotifications: true });
            if (field.current) toMath(field.current);
          }}
          className="font-mono !text-sm"
          spellCheck={false}
        />
      )}
      <Palette
        disabled={state !== 'ready'}
        onInsert={insert}
        side={
          <div className="flex gap-1">
            <IconToggle icon={FormulaInline} label={t('Trong dòng chữ')} on={!display} onClick={() => setDisplay(false)} />
            <IconToggle icon={FormulaBlock} label={t('Riêng một dòng')} on={display} onClick={() => setDisplay(true)} />
            <IconToggle icon={Lightning} label={t('Cách gõ nhanh')} expands on={panel === 'keys'} onClick={() => setPanel(panel === 'keys' ? null : 'keys')} />
            <IconToggle icon={Code} label={t('Mã LaTeX của công thức')} expands on={panel === 'code'} onClick={() => setPanel(panel === 'code' ? null : 'code')} />
          </div>
        }
      />
      <div role="group" aria-label={t('Học sinh sẽ thấy')} title={t('Học sinh sẽ thấy')} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-xl bg-bg p-3">
        <Eye size={20} className="text-muted" aria-hidden />
        <div className="min-w-0">
        {html === null ? (
          <p role="alert" className="text-sm text-bad">{t('Công thức chưa hoàn chỉnh, gia sư kiểm tra lại ô còn trống hoặc dấu ngoặc.')}</p>
        ) : html ? (
          <div className="math-content overflow-x-auto text-lg" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <p className="text-muted">{t('Chưa có công thức.')}</p>
        )}
        {blank && html && <p className="mt-1 text-sm text-warn">{t('Còn ô trống chưa điền trong công thức.')}</p>}
        </div>
      </div>
    </Dialog>
  );
}
