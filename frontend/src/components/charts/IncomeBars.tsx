import { monthLabel } from '@toan12/shared';
import { useNoScroll, useSize } from '../../lib/hooks';
import { ChartBox, EmptyChart, useTip } from './common';

const L = 52;
const R = 12;
const T = 12;
const B = 22;

const fmtM = (n: number) => (n >= 1_000_000 ? (n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr' : Math.round(n / 1000) + 'k');
const fmtFull = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';

/** Thu nhập theo tháng (12 tháng): cột tổng, phần đã thanh toán tô đậm */
export function IncomeBars({ months }: { months: { month: string; sessions: number; amount: number; paidAmount: number }[] }) {
  const { tip, show, hide } = useTip();
  const fit = useNoScroll();
  const { ref, width, height } = useSize<HTMLDivElement>(640, 220);
  const W = width || 640;
  const H = fit ? Math.max(90, height) : 220;
  if (!months.length || months.every((m) => m.amount === 0)) return <EmptyChart title="Chưa có thu nhập" hint="Ghi buổi học để thấy thu nhập từng tháng." />;
  const n = months.length;
  const max = Math.max(...months.map((m) => m.amount), 1);
  const slot = (W - L - R) / n;
  const cx = (i: number) => L + slot * i + slot / 2;
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const bw = Math.min(34, slot * 0.6);
  return (
    <div ref={ref} className="min-w-0 fit:min-h-0 fit:flex-1 fit:basis-0">
      <ChartBox
        w={W}
        h={H}
        tip={tip}
        label="Thu nhập 12 tháng gần nhất"
        table={{ caption: 'Thu nhập theo tháng', head: ['Tháng', 'Số buổi', 'Thu nhập', 'Đã thanh toán'], rows: months.map((m) => [monthLabel(m.month), m.sessions, fmtFull(m.amount), fmtFull(m.paidAmount)]) }}
      >
        {[0, max / 2, max].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="stroke-line" strokeDasharray={g === 0 ? undefined : '3 4'} />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" className="fill-muted" fontSize={12}>
              {g === 0 ? '0' : fmtM(g)}
            </text>
          </g>
        ))}
        {months.map((m, i) => (
          <g key={m.month} onPointerEnter={() => show(cx(i), y(m.amount) - 4, <><strong>{monthLabel(m.month)}</strong><br />{fmtFull(m.amount)}, {m.sessions} buổi<br />Đã thu {fmtFull(m.paidAmount)}</>)} onPointerLeave={hide}>
            <rect x={cx(i) - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
            <rect x={cx(i) - bw / 2} y={y(m.amount)} width={bw} height={Math.max(0, y(0) - y(m.amount))} rx={5} className="fill-primary" opacity={0.35} />
            <rect x={cx(i) - bw / 2} y={y(m.paidAmount)} width={bw} height={Math.max(0, y(0) - y(m.paidAmount))} rx={5} className="fill-primary" />
            <text x={cx(i)} y={H - 5} textAnchor="middle" className="fill-muted" fontSize={12}>
              T{Number(m.month.slice(5))}
            </text>
          </g>
        ))}
      </ChartBox>
    </div>
  );
}

export function IncomeLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-primary" aria-hidden /> Đã thanh toán</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-primary/35" aria-hidden /> Chưa thanh toán</span>
    </p>
  );
}
