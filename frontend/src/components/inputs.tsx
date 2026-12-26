// Ô trả lời của học sinh: trắc nghiệm, đúng/sai, trả lời ngắn (4 ô).
import { t } from '@toan12/shared';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Backspace, CheckCircle, Circle } from './icons';
import type { Choice, FigureMap } from '@toan12/shared';
import { MathText } from './MathText';
import { OPTION_LABELS, TF_LABELS } from './QuestionView';
import { cx } from './ui';
import { useMediaQuery } from '../lib/hooks';

// ---------- Trắc nghiệm ----------
export function McqInput({ options, figures, value, onChange, disabled }: { options: string[]; figures: FigureMap; value: Choice | null; onChange: (v: Choice | null) => void; disabled?: boolean }) {
  // Phím tắt 1-4 / A-D khi nhóm đang có focus
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toUpperCase();
    const idx = '1234'.includes(k) && k.length === 1 ? Number(k) - 1 : 'ABCD'.indexOf(k);
    if (idx >= 0 && idx < 4 && k.length === 1) {
      const c = OPTION_LABELS[idx]!;
      onChange(value === c ? null : c);
      e.preventDefault();
    }
  };
  return (
    <div role="radiogroup" aria-label={t('Chọn một phương án')} onKeyDown={onKey} className="grid gap-2.5 sm:grid-cols-2">
      {options.map((o, i) => {
        const c = OPTION_LABELS[i]!;
        const on = value === c;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(on ? null : c)}
            className={cx(
              'flex min-h-14 items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-left transition active:scale-[0.98]',
              on ? 'border-primary bg-primary-soft' : 'border-control bg-surface hover:border-primary',
            )}
          >
            <span className={cx('mt-0.5 shrink-0 text-base font-bold', on ? 'text-primary' : 'text-muted')}>{c}.</span>
            <span className="min-w-0 flex-1">
              <MathText source={o} figures={figures} />
            </span>
            {on ? <CheckCircle size={24} weight="fill" className="mt-0.5 shrink-0 text-primary" aria-hidden /> : <Circle size={24} className="mt-0.5 shrink-0 text-control" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Đúng / Sai ----------
type TfValue = [boolean | null, boolean | null, boolean | null, boolean | null];
export function TfInput({ options, figures, value, onChange, disabled }: { options: string[]; figures: FigureMap; value: TfValue; onChange: (v: TfValue) => void; disabled?: boolean }) {
  const set = (i: number, v: boolean) => {
    const next = [...value] as TfValue;
    next[i] = next[i] === v ? null : v; // bấm lại để bỏ chọn
    onChange(next);
  };
  return (
    <div className="grid gap-2.5">
      {options.map((o, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 shrink-0 font-bold text-muted">{TF_LABELS[i]})</span>
            <div className="min-w-0 flex-1">
              <MathText source={o} figures={figures} />
            </div>
          </div>
          <div role="radiogroup" aria-label={t('Mệnh đề {0}', TF_LABELS[i])} className="inline-flex gap-1 rounded-xl border border-line bg-bg p-1 justify-self-start sm:justify-self-end">
            {([true, false] as const).map((b) => {
              const on = value[i] === b;
              return (
                <button
                  key={String(b)}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={disabled}
                  onClick={() => set(i, b)}
                  className={cx(
                    'min-h-10 min-w-20 rounded-lg px-4 font-semibold transition active:scale-[0.98]',
                    on ? (b ? 'bg-good text-on-primary' : 'bg-bad text-on-primary') : 'text-muted hover:text-ink',
                  )}
                >
                  {b ? t('Đúng') : t('Sai')}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Trả lời ngắn: 4 ô ----------
const CELLS = 4;
const ALLOWED = /[0-9,\-]/;

/** Làm sạch chuỗi dán/nhập: bỏ ký tự lạ, "." thành ",", "-" chỉ ở đầu, tối đa một ",". */
function clean(raw: string): string {
  let out = '';
  for (const ch0 of raw.replace(/\./g, ',')) {
    if (!ALLOWED.test(ch0)) continue;
    if (ch0 === '-' && out.length > 0) continue;
    if (ch0 === ',' && (out.includes(',') || out === '' || out === '-')) continue;
    out += ch0;
    if (out.length >= CELLS) break;
  }
  return out;
}

export function ShortInput({ value, onChange, disabled }: { value: string | null; onChange: (v: string | null) => void; disabled?: boolean }) {
  const text = value ?? '';
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [caret, setCaret] = useState(0);
  const coarse = useMediaQuery('(pointer: coarse)');

  const commit = (s: string) => onChange(s === '' ? null : s);
  const focusCell = (i: number) => {
    const c = Math.max(0, Math.min(CELLS - 1, i));
    setCaret(c);
    requestAnimationFrame(() => refs.current[c]?.focus());
  };

  /** Gõ một ký tự tại vị trí `at` (ghi đè nếu đã có, nối thêm nếu ở cuối). */
  const typeChar = (ch: string, at: number) => {
    const pos = Math.min(at, text.length);
    const head = text.slice(0, pos) + ch;
    if (clean(head) !== head) return; // ký tự không hợp lệ ở vị trí này
    commit(clean(head + text.slice(pos + 1)));
    focusCell(pos + 1);
  };
  const backspace = (at: number) => {
    if (at < text.length) {
      commit(text.slice(0, at) + text.slice(at + 1));
      focusCell(at);
    } else if (at > 0) {
      commit(text.slice(0, at - 1) + text.slice(at));
      focusCell(at - 1);
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      backspace(i);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      if (i < text.length) commit(text.slice(0, i) + text.slice(i + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(i + 1);
    } else if (e.key.length === 1) {
      e.preventDefault();
      const ch = e.key === '.' ? ',' : e.key;
      if (ALLOWED.test(ch)) typeChar(ch, i);
    }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const s = clean(e.clipboardData.getData('text'));
    commit(s);
    focusCell(Math.min(s.length, CELLS - 1));
  };

  useEffect(() => {
    if (value === null) setCaret(0);
  }, [value]);

  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', ','];
  return (
    <div>
      <div role="group" aria-label={t('Đáp án trả lời ngắn, tối đa 4 ký tự')} className="flex gap-2" onPaste={onPaste}>
        {Array.from({ length: CELLS }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={text[i] ?? ''}
            readOnly // mọi thao tác đi qua onKeyDown để kiểm soát ký tự
            inputMode={coarse ? 'none' : 'text'}
            aria-label={t('Ô {0}', i + 1)}
            disabled={disabled}
            onFocus={() => setCaret(i)}
            onKeyDown={(e) => onKey(e, i)}
            onChange={() => undefined}
            autoComplete="off"
            className={cx(
              'h-16 w-14 rounded-xl border-2 bg-surface text-center text-2xl font-bold text-ink transition',
              caret === i ? 'border-primary' : 'border-control',
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">{t('Dùng dấu phẩy cho số thập phân, dấu trừ ở ô đầu nếu là số âm. Tối đa 4 ký tự.')}</p>
      {coarse && !disabled && (
        <div className="mt-3 grid max-w-xs grid-cols-3 gap-2" aria-label={t('Bàn phím số')}>
          {keys.map((k) => (
            <button key={k} type="button" onClick={() => typeChar(k, caret)} className="min-h-12 rounded-xl border border-control bg-surface text-xl font-semibold active:scale-[0.96] active:bg-primary-soft">
              {k}
            </button>
          ))}
          <button type="button" aria-label={t('Xoá')} onClick={() => backspace(caret)} className="col-span-3 flex min-h-12 items-center justify-center rounded-xl border border-control bg-surface active:scale-[0.98] active:bg-primary-soft">
            <Backspace size={24} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
