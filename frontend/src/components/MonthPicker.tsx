import { CaretLeft, CaretRight } from './icons';
import { monthLabel } from '@toan12/shared';
import { shiftMonth } from '../lib/format';
import { IconButton } from './ui';

/** Điện thoại: chọn tháng ngay trong trang (máy tính đã có ở dải trái) */
export function PhoneMonth(p: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-1 fit:hidden">
      <MonthPicker {...p} />
    </div>
  );
}

/** Chọn tháng bằng hai nút trước / sau */
export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-1">
      <IconButton className="!size-9 pointer-coarse:!size-11" label="Tháng trước" onClick={() => onChange(shiftMonth(month, -1))}>
        <CaretLeft size={20} aria-hidden />
      </IconButton>
      <span className="whitespace-nowrap text-center text-sm font-semibold">{monthLabel(month)}</span>
      <IconButton className="!size-9 pointer-coarse:!size-11" label="Tháng sau" onClick={() => onChange(shiftMonth(month, 1))}>
        <CaretRight size={20} aria-hidden />
      </IconButton>
    </div>
  );
}
