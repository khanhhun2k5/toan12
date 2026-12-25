// Ô chọn ngày (kèm giờ): luôn viết ngày/tháng/năm, giờ 24, tuần bắt đầu từ T2.
// Không dùng ô ngày có sẵn của trình duyệt vì cách viết của nó đổi theo ngôn ngữ máy.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { WEEKDAYS_SHORT, addDays, isDate, vnDate, weeksOf, t } from '@toan12/shared';
import { fmtDayLong, fmtYmd, shiftMonth } from '../lib/format';
import { CalendarBlank } from './icons';
import { MonthPicker } from './MonthPicker';
import { Button, Select, TextInput, cx } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');
const range = (n: number, step = 1) => Array.from({ length: Math.ceil(n / step) }, (_, i) => pad(i * step));
const DEFAULT_TIME = '21:00';
const show = (v: string) => (v ? fmtYmd(v.slice(0, 10)) + (v.length > 10 ? ' ' + v.slice(11, 16) : '') : '');

/** "5/1/2027 7:30" -> "2027-01-05T07:30"; sai thì null */
function parse(text: string, withTime: boolean, time: string): string | null {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[\s,]+(\d{1,2})[:h](\d{2}))?$/.exec(text.trim());
  if (!m) return null;
  const ymd = `${m[3]}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
  if (!isDate(ymd)) return null;
  if (!withTime) return ymd;
  if (m[4] && (Number(m[4]) > 23 || Number(m[5]) > 59)) return null;
  return `${ymd}T${m[4] ? `${pad(Number(m[4]))}:${m[5]}` : time}`;
}

/** Giờ và phút theo 24 giờ. `optional`: cho phép để trống. */
export function TimeSelect({ value, onChange, label, optional, fill }: { value: string; onChange: (v: string) => void; label: string; optional?: boolean; /** Giãn hết bề ngang khung chứa */ fill?: boolean }) {
  const [h = '', m = ''] = value.split(':');
  const width = fill ? 'min-w-0 flex-1 !px-2 tnum' : '!w-20 !px-2.5 tnum';
  const minutes = range(60, 5);
  if (m && !minutes.includes(m)) minutes.push(m);
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <Select aria-label={t('{0}: giờ', label)} className={width} value={h} onChange={(e) => onChange(e.target.value ? `${e.target.value}:${m || '00'}` : '')}>
        {(optional || !h) && <option value="">--</option>}
        {range(24).map((x) => (
          <option key={x}>{x}</option>
        ))}
      </Select>
      <span aria-hidden>:</span>
      <Select aria-label={t('{0}: phút', label)} className={width} value={m} disabled={!h} onChange={(e) => onChange(`${h}:${e.target.value}`)}>
        {!m && <option value="">--</option>}
        {minutes.sort().map((x) => (
          <option key={x}>{x}</option>
        ))}
      </Select>
    </div>
  );
}

/** Giá trị "YYYY-MM-DD", hoặc "YYYY-MM-DDTHH:MM" khi có `withTime`; '' = chưa chọn. */
export function DatePicker({ value, onChange, label, withTime = false, invalid }: { value: string; onChange: (v: string) => void; label: string; withTime?: boolean; invalid?: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const today = vnDate();
  const date = value.slice(0, 10);
  const time = value.slice(11, 16) || DEFAULT_TIME;
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  /** Ngày đang được trỏ tới bằng bàn phím; cũng quyết định tháng đang hiện */
  const [cursor, setCursor] = useState(date || today);
  const month = cursor.slice(0, 7);

  const place = () => {
    const a = input.current!.getBoundingClientRect();
    const p = pop.current!;
    const below = a.bottom + 4;
    const top = below + p.offsetHeight <= innerHeight - 8 ? below : a.top - p.offsetHeight - 4 >= 8 ? a.top - p.offsetHeight - 4 : Math.max(8, innerHeight - p.offsetHeight - 8);
    p.style.top = `${top}px`;
    p.style.left = `${Math.max(8, Math.min(a.left, innerWidth - p.offsetWidth - 8))}px`;
  };
  const openIt = () => {
    if (pop.current?.matches(':popover-open')) return;
    setCursor(date || today);
    pop.current?.showPopover();
    place();
  };
  const close = () => {
    pop.current?.hidePopover();
    input.current?.focus();
  };
  // Trang cuộn hoặc đổi cỡ thì bảng lịch đi theo ô nhập
  useEffect(() => {
    if (!open) return;
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    return () => {
      removeEventListener('resize', place);
      removeEventListener('scroll', place, true);
    };
  }, [open]);

  const commit = () => {
    if (text === null) return;
    const v = text.trim() ? parse(text, withTime, time) : '';
    if (v !== null) onChange(v);
    setText(null); // gõ sai thì trả về giá trị cũ
  };
  const pick = (d: string) => {
    setText(null);
    setCursor(d);
    onChange(withTime ? `${d}T${time}` : d);
    if (!withTime) close();
  };
  const focusDay = (d: string) => {
    setCursor(d);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-d="${d}"]`)?.focus());
  };
  const onGridKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const to = step ? addDays(cursor, step) : e.key === 'PageUp' ? `${shiftMonth(month, -1)}-01` : e.key === 'PageDown' ? `${shiftMonth(month, 1)}-01` : null;
    if (!to) return;
    e.preventDefault();
    focusDay(to);
  };

  return (
    <div className="relative">
      <TextInput
        ref={input}
        role="combobox"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        autoComplete="off"
        placeholder={withTime ? t('ngày/tháng/năm giờ:phút') : t('ngày/tháng/năm')}
        className="pr-11 tnum"
        invalid={invalid}
        value={text ?? show(value)}
        onChange={(e) => setText(e.target.value)}
        onClick={openIt}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            pop.current?.hidePopover();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            openIt();
            focusDay(date || today);
          }
        }}
      />
      <button type="button" tabIndex={-1} aria-label={t('Mở lịch: {0}', label)} onClick={openIt} className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-xl text-primary">
        <CalendarBlank size={20} aria-hidden />
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t('Lịch: {0}', label)}
        onToggle={(e) => setOpen(e.newState === 'open')}
        className="fixed inset-auto m-0 w-76 rounded-2xl border border-line bg-surface p-3 text-ink shadow-2xl"
      >
        <MonthPicker month={month} onChange={(m) => setCursor(`${m}-01`)} />
        <div className="mt-1 grid grid-cols-7 text-center text-xs font-semibold text-muted" aria-hidden>
          {WEEKDAYS_SHORT.map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div ref={grid} role="group" aria-label={t('Chọn ngày')} onKeyDown={onGridKey} className="grid grid-cols-7 gap-0.5">
          {weeksOf(month)
            .flat()
            .map((d, i) =>
              d ? (
                <button
                  key={d}
                  type="button"
                  data-d={d}
                  tabIndex={d === cursor ? 0 : -1}
                  aria-pressed={d === date}
                  aria-current={d === today ? 'date' : undefined}
                  aria-label={fmtDayLong(d)}
                  onClick={() => pick(d)}
                  className={cx('h-9 rounded-lg text-sm tnum transition', d === date ? 'bg-primary font-bold text-on-primary' : 'hover:bg-primary-soft', d === today && d !== date && 'font-bold text-primary ring-1 ring-inset ring-primary')}
                >
                  {Number(d.slice(8))}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
          {withTime ? (
            <TimeSelect label={t('Giờ')} value={time} onChange={(t) => onChange(`${date || cursor}T${t}`)} />
          ) : (
            <Button variant="ghost" small onClick={() => pick(today)}>
              {t('Hôm nay')}
            </Button>
          )}
          <Button small onClick={close}>
            {t('Xong')}
          </Button>
        </div>
      </div>
    </div>
  );
}
