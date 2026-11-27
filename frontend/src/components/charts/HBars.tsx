// Cột ngang dùng chung cho TypeBars và TopicBars: nhãn trái, % ghi ở cuối cột.
import { fmtPct } from '../../lib/format';
import { ChartBox, EmptyChart, FILL, ratioColor, trunc, useTip } from './common';

export interface BarRow {
  label: string;
  ratio: number; // 0..1
  detail: string;
}

const W = 640;
const L = 170;
const R = 56;
const ROW = 38;

export function HBars({ rows, label, caption, emptyTitle, emptyHint }: { rows: BarRow[]; label: string; caption: string; emptyTitle: string; emptyHint: string }) {
  const { tip, show, hide } = useTip();
  if (!rows.length) return <EmptyChart title={emptyTitle} hint={emptyHint} />;
  const H = rows.length * ROW + 12;
  const bw = W - L - R;
  return (
    <ChartBox
      w={W}
      h={H}
      tip={tip}
      label={label}
      table={{ caption, head: ['Mục', 'Tỉ lệ', 'Chi tiết'], rows: rows.map((r) => [r.label, fmtPct(r.ratio), r.detail]) }}
    >
      <line x1={L} x2={L} y1={4} y2={H - 4} className="stroke-line" strokeWidth={1} />
      {rows.map((r, i) => {
        const cy = 6 + i * ROW + ROW / 2;
        const w = Math.max(2, r.ratio * bw);
        return (
          <g key={r.label} onPointerEnter={() => show(L + w, cy - 14, <><strong>{r.label}</strong><br />{fmtPct(r.ratio)}, {r.detail}</>)} onPointerLeave={hide}>
            <rect x={0} y={cy - ROW / 2} width={W} height={ROW} fill="transparent" />
            <text x={L - 10} y={cy + 4} textAnchor="end" className="fill-ink" fontSize={13}>
              {trunc(r.label, 22)}
            </text>
            <rect x={L} y={cy - 9} width={w} height={18} rx={6} className={FILL[ratioColor(r.ratio)]} />
            <text x={L + w + 8} y={cy + 4} className="fill-ink" fontSize={13} fontWeight={700}>
              {fmtPct(r.ratio)}
            </text>
          </g>
        );
      })}
    </ChartBox>
  );
}
