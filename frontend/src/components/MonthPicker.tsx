import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { monthLabel } from '@toan12/shared';
import { shiftMonth } from '../lib/format';
import { IconButton } from './ui';

/** Chọn tháng bằng hai nút trước / sau */
export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <IconButton label="Tháng trước" onClick={() => onChange(shiftMonth(month, -1))}>
        <CaretLeft size={20} aria-hidden />
      </IconButton>
      <span className="min-w-36 text-center text-lg font-semibold">{monthLabel(month)}</span>
      <IconButton label="Tháng sau" onClick={() => onChange(shiftMonth(month, 1))}>
        <CaretRight size={20} aria-hidden />
      </IconButton>
    </div>
  );
}
