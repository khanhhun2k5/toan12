// Phân phối điểm: biểu đồ tần số theo khoảng 1 điểm, hộp tứ phân vị phía trên và bảng số đặc trưng.
import { TARGET_SCORE, scoreBins, scoreSummary, type ScoreSummary } from '@toan12/shared';
import { ChartBox, EmptyChart, useTip } from '../../components/charts/common';
import { fmtPct, fmtScore } from '../../lib/format';
import { useNoScroll, useSize } from '../../lib/hooks';

/** Các số đặc trưng theo thứ tự đọc: trung tâm, tứ phân vị, hai đầu, độ phân tán */
export const summaryRows = (s: ScoreSummary): { label: string; short?: string; value: string }[] => [
  { label: 'Trung bình', value: fmtScore(s.mean) },
  { label: 'Trung vị', value: fmtScore(s.median) },
  { label: 'Tứ phân vị Q1', short: 'Q1', value: fmtScore(s.q1) },
  { label: 'Tứ phân vị Q3', short: 'Q3', value: fmtScore(s.q3) },
  { label: 'Thấp nhất', value: fmtScore(s.min) },
  { label: 'Cao nhất', value: fmtScore(s.max) },
  { label: 'Biến thiên', value: fmtScore(s.range) },
  { label: 'Khoảng Q3 - Q1', short: 'Q3 - Q1', value: fmtScore(s.iqr) },
  { label: 'Độ lệch chuẩn', value: fmtScore(s.sd) },
  { label: `Từ ${TARGET_SCORE} điểm`, value: `${s.passed}/${s.count}` },
];
export const binLabel = (i: number) => (i === 9 ? 'Từ 9 đến 10' : `Từ ${i} đến dưới ${i + 1}`);

/** Hình học dùng chung cho màn hình và bản in */
export interface HistogramColors {
  low: string;
  high: string;
  axis: string;
  text: string;
  mark: string;
}
export function Histogram({ scores, w, h, colors, onHover }: { scores: number[]; w: number; h: number; colors: HistogramColors; onHover?: (i: number | null, x: number, y: number) => void }) {
  const bins = scoreBins(scores);
  const s = scoreSummary(scores)!;
  const box = h >= 105 && s.count >= 4;
  const [L, R, T, B] = [6, 6, box ? 34 : 16, 18];
  const x = (v: number) => L + (v / 10) * (w - L - R);
  const top = Math.max(...bins);
  const y = (n: number) => T + (1 - n / top) * (h - T - B);
  const step = x(1) - x(0);
  return (
    <>
      {bins.map((n, i) => (
        <g key={i}>
          {n > 0 && (
            <>
              <rect x={x(i) + 1} y={y(n)} width={step - 2} height={h - B - y(n)} rx={2} fill={i >= TARGET_SCORE ? colors.high : colors.low} />
              <text x={x(i) + step / 2} y={y(n) - 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={colors.text}>
                {n}
              </text>
            </>
          )}
          {onHover && <rect x={x(i)} y={0} width={step} height={h} fill="transparent" onPointerMove={() => onHover(i, x(i) + step / 2, Math.max(20, y(n) - 14))} onPointerLeave={() => onHover(null, 0, 0)} />}
        </g>
      ))}
      <line x1={L} x2={w - R} y1={h - B} y2={h - B} stroke={colors.axis} />
      {[0, 2, 4, 6, 8, 10].map((v) => (
        <text key={v} x={x(v)} y={h - 4} textAnchor={v === 10 ? 'end' : v === 0 ? 'start' : 'middle'} fontSize={12} fill={v === TARGET_SCORE ? colors.mark : colors.axis} fontWeight={v === TARGET_SCORE ? 700 : 400}>
          {v}
        </text>
      ))}
      {box && (
        <g stroke={colors.text} strokeWidth={1.4} pointerEvents="none">
          <line x1={x(s.min)} x2={x(s.max)} y1={9} y2={9} />
          <line x1={x(s.min)} x2={x(s.min)} y1={5} y2={13} />
          <line x1={x(s.max)} x2={x(s.max)} y1={5} y2={13} />
          <rect x={x(s.q1)} y={3} width={Math.max(2, x(s.q3) - x(s.q1))} height={12} rx={2} fill={colors.low} />
          <line x1={x(s.median)} x2={x(s.median)} y1={3} y2={15} stroke={colors.mark} strokeWidth={3} />
        </g>
      )}
    </>
  );
}

const SCREEN: HistogramColors = { low: 'color-mix(in srgb, var(--primary) 45%, var(--surface))', high: 'var(--primary)', axis: 'var(--muted)', text: 'var(--ink)', mark: 'var(--focus)' };

export function ScoreDistribution({ scores }: { scores: number[] }) {
  const fit = useNoScroll();
  const { ref, width, height } = useSize<HTMLDivElement>(300, 180);
  const { tip, show, hide } = useTip();
  const s = scoreSummary(scores);
  if (!s) return <EmptyChart title="Chưa có điểm trong kỳ này" hint="Chọn kỳ dài hơn, hoặc chờ bài đầu tiên được nộp." />;
  const bins = scoreBins(scores);
  const W = width || 300;
  const H = fit ? Math.max(80, height) : 180;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_auto] fit:min-h-0 fit:flex-1">
      <div ref={ref} className="min-w-0 fit:min-h-0 fit:overflow-hidden">
        <ChartBox
          w={W}
          h={H}
          tip={tip}
          label={`Phân phối điểm của ${s.count} bài, trung vị ${fmtScore(s.median)}`}
          table={{ caption: 'Số bài theo khoảng điểm', head: ['Khoảng điểm', 'Số bài'], rows: bins.map((n, i) => [binLabel(i), n]) }}
        >
          <Histogram
            scores={scores}
            w={W}
            h={H}
            colors={SCREEN}
            onHover={(i, x, y) =>
              i === null
                ? hide()
                : show(x, y, (
                    <>
                      <strong>{bins[i]} bài</strong>, {fmtPct(bins[i]! / s.count)}
                      <br />
                      {binLabel(i)} điểm
                    </>
                  ))
            }
          />
        </ChartBox>
      </div>
      <dl className="grid grid-cols-2 content-between gap-x-4 2xl:content-center text-[13px] leading-tight sm:gap-x-3 fit:text-xs 2xl:fit:text-[13px]">
        {summaryRows(s).map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-2 border-b border-line py-1 fit:py-0 2xl:fit:py-1.5">
            <dt className="whitespace-nowrap text-muted">
              {r.short ? (
                <>
                  <span className="hidden fit:max-2xl:inline" aria-hidden>
                    {r.short}
                  </span>
                  <span className="fit:max-2xl:sr-only">{r.label}</span>
                </>
              ) : (
                r.label
              )}
            </dt>
            <dd className="font-bold tnum">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
