import { CaretLeft, CaretRight } from './icons';
import { monthLabel } from '@toan12/shared';
import { shiftMonth } from '../lib/format';
import { IconButton } from './ui';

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
