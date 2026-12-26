// Thu học phí theo tháng: mỗi hàng một học sinh, mỗi cột một tháng. Học phí gần như cố định nên điều cần thấy
// là tháng nào chưa thu, không phải chiều cao cột. Bấm một tháng để mở tháng đó.
import { formatVnd, monthLabel, vnMonth, type SalaryHistory, type SalaryHistoryRow, locale, monthShort, t } from '@toan12/shared';
import { useNoScroll } from '../../lib/hooks';
import { CheckCircle, Hourglass, WarningCircle } from '../icons';
import { Fit } from '../layout';
import { cx } from '../ui';
import { EmptyChart } from './common';

type Cell = SalaryHistoryRow['months'][number];
type State = 'paid' | 'due' | 'open' | null;
/** due: tháng đã qua mà chưa thu; open: tháng này, chưa tới kỳ thu */
export const payState = (m: { month: string; amount: number; paid: boolean }): State => (!m.amount ? null : m.paid ? 'paid' : m.month < vnMonth() ? 'due' : 'open');
/** Tiền các tháng đã qua mà chưa thu */
export const oldDebt = (rows: SalaryHistoryRow[]): number => rows.flatMap((r) => r.months).reduce((s, m) => s + (payState(m) === 'due' ? m.amount : 0), 0);

const TEXT = { paid: t('đã thu'), due: t('chưa thu'), open: t('chưa tới kỳ thu') };
export function PayMark({ state, size = 20 }: { state: State; size?: number }) {
  if (state === 'paid') return <CheckCircle size={size} weight="fill" className="text-primary" aria-hidden />;
  if (state === 'due') return <WarningCircle size={size} className="text-focus" weight="bold" aria-hidden />;
  if (state === 'open') return <Hourglass size={size} className="text-muted" aria-hidden />;
  return null;
}

/** Số tiền viết gọn theo triệu, cho chỗ hẹp */
export const shortVnd = (n: number) => t('{0} triệu', million(n));
const million = (n: number) => (n / 1_000_000).toLocaleString(locale(), { maximumFractionDigits: 1 });

export function PaymentGrid({ data, rows, month, onMonth, compact }: { /** Trang chủ: thấp hơn, bỏ dòng cộng tiền */ compact?: boolean; data: SalaryHistory; rows: SalaryHistoryRow[]; month?: string; onMonth: (m: string) => void }) {
  const fit = useNoScroll();
  if (!rows.length) return <EmptyChart title={t('Chưa có học phí')} hint={t('Ghi buổi học để theo dõi việc thu tiền từng tháng.')} />;
  const from = fit ? 0 : Math.max(0, data.months.length - 6); // điện thoại: 6 tháng gần nhất
  const months = data.months.slice(from).map((m) => m.month);
  const total = (i: number) => rows.reduce((s, r) => s + r.months[from + i]!.amount, 0);
  const cell = (r: SalaryHistoryRow, m: Cell) => {
    const st = payState(m);
    if (!st) return null;
    const text = t('{0}: {1} buổi, {2}, {3}', monthLabel(m.month), m.sessions, formatVnd(m.amount), TEXT[st]);
    return (
      <button type="button" title={text} aria-label={`${r.studentName}, ${text}`} onClick={() => onMonth(m.month)} className="flex h-7 w-full items-center justify-center rounded-md hover:bg-primary-soft pointer-coarse:h-11">
        <PayMark state={st} />
      </button>
    );
  };
  return (
    <Fit items={rows} row={fit ? (compact ? 30 : 34) : 46} head={compact ? 38 : 64} unit={t('học sinh')}>
      {(slice) => (
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">{t('Tình trạng thu học phí theo tháng')}</caption>
          <thead className="text-xs text-muted">
            <tr className="h-9">
              <th className="w-[24%] text-left font-medium">{t('Học sinh')}</th>
              {months.map((m, i) => (
                <th key={m} scope="col" className={cx('font-medium leading-none tnum', m === month && 'rounded-t-lg bg-primary-soft font-bold text-primary')}>
                  {monthShort(Number(m.slice(5)))}
                  <span className="mt-0.5 block text-xs font-normal">{i === 0 || m.endsWith('-01') ? m.slice(0, 4) : ' '}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => (
              <tr key={r.studentId} className={cx('border-t border-line', compact ? 'h-[30px]' : 'h-[34px]')}>
                <th scope="row" className="truncate pr-1 text-left font-medium" title={r.studentName}>
                  {r.studentName.split(' ').slice(-2).join(' ')}
                </th>
                {r.months.slice(from).map((m) => (
                  <td key={m.month} className={cx('p-0', m.month === month && 'bg-primary-soft')}>
                    {cell(r, m)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {!compact && <tfoot>
            <tr className="h-7 border-t border-control text-xs tnum">
              <th scope="row" className="truncate text-left font-medium text-muted" title={t('Thu nhập, triệu đồng')}>
                {t('Triệu đồng')}
              </th>
              {months.map((m, i) => (
                <td key={m} title={`${monthLabel(m)}: ${formatVnd(total(i))}`} className={cx('text-center font-semibold', m === month && 'rounded-b-lg bg-primary-soft text-primary')}>
                  {total(i) ? million(total(i)) : ''}
                </td>
              ))}
            </tr>
          </tfoot>}
        </table>
      )}
    </Fit>
  );
}

export function PaymentLegend({ debt = 0 }: { debt?: number }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 text-xs text-muted">
      {(['paid', 'due', 'open'] as const).map((s) => (
        <span key={s} className="inline-flex items-center gap-1 first-letter:uppercase">
          <PayMark state={s} size={15} /> {TEXT[s][0]!.toUpperCase() + TEXT[s].slice(1)}
        </span>
      ))}
      {debt > 0 && <span className="ml-auto font-semibold text-focus tnum fit:max-[1279px]:hidden">{t('Nợ các tháng trước: {0}', formatVnd(debt))}</span>}
    </div>
  );
}
