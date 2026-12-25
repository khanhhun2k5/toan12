import type { ReactNode } from 'react';
import { CaretLeft, CaretRight } from './icons';
import { monthLabel, vnMonth, monthShort, t } from '@toan12/shared';
import { shiftMonth } from '../lib/format';
import { IconButton, cx } from './ui';

/** Điện thoại: chọn tháng ngay trong trang (máy tính đã có ở dải trái) */
export function PhoneMonth(p: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-1 fit:hidden">
      <MonthPicker {...p} />
    </div>
  );
}

/** Chọn thẳng một tháng trong năm; `mark` là dấu nhỏ dưới tên tháng (vd: đã thu, chưa thu) */
export function MonthTiles({ month, onChange, mark }: { month: string; onChange: (m: string) => void; mark?: (m: string) => { icon: ReactNode; text: string } | null }) {
  const now = vnMonth();
  const year = month.slice(0, 4);
  const go = (d: number) => onChange(shiftMonth(month, d * 12));
  return (
    <div role="group" aria-label={t('Chọn tháng')} className="grid gap-1">
      <div className="flex items-center justify-between">
        <IconButton className="!size-9 pointer-coarse:!size-11" label={t('Năm trước')} onClick={() => go(-1)}>
          <CaretLeft size={20} aria-hidden />
        </IconButton>
        <span className="text-sm font-semibold tnum">{t('Năm {0}', year)}</span>
        <IconButton className="!size-9 pointer-coarse:!size-11" label={t('Năm sau')} onClick={() => go(1)}>
          <CaretRight size={20} aria-hidden />
        </IconButton>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 12 }, (_, i) => {
          const m = `${year}-${String(i + 1).padStart(2, '0')}`;
          const k = mark?.(m);
          return (
            <button
              key={m}
              type="button"
              aria-pressed={m === month}
              aria-current={m === now ? 'date' : undefined}
              aria-label={monthLabel(m) + (k ? `, ${k.text}` : '')}
              title={k?.text}
              onClick={() => onChange(m)}
              className={cx('flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg border text-[13px] font-medium leading-none transition', m === month ? 'border-primary bg-primary-soft text-primary' : 'border-line hover:border-control hover:bg-primary-soft', m > now && m !== month && 'text-muted', m === now && 'font-bold')}
            >
              {monthShort(i + 1)}
              <span className="flex h-3.5 items-center">{k?.icon}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Chọn tháng bằng hai nút trước / sau */
export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-1">
      <IconButton className="!size-9 pointer-coarse:!size-11" label={t('Tháng trước')} onClick={() => onChange(shiftMonth(month, -1))}>
        <CaretLeft size={20} aria-hidden />
      </IconButton>
      <span className="whitespace-nowrap text-center text-sm font-semibold">{monthLabel(month)}</span>
      <IconButton className="!size-9 pointer-coarse:!size-11" label={t('Tháng sau')} onClick={() => onChange(shiftMonth(month, 1))}>
        <CaretRight size={20} aria-hidden />
      </IconButton>
    </div>
  );
}
