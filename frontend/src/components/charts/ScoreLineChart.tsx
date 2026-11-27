import type { StudentStats } from '@toan12/shared';
import { fmtDateShort, fmtScore, fmtDate } from '../../lib/format';
import { ChartBox, EmptyChart, FILL, scoreColor, trunc, useTip } from './common';

const W = 640;
const H = 270;
const L = 38;
const R = 24;
const T = 14;
const B = 34;

/** Điểm từng bài (thang 10): điểm tròn theo ngưỡng, đường TB trượt 3 bài, vùng 8-10 tô nhạt. */
export function ScoreLineChart({ timeline }: { timeline: StudentStats['timeline'] }) {
  const { tip, show, hide } = useTip();
  if (!timeline.length) return <EmptyChart title="Chưa có điểm" hint="Biểu đồ sẽ hiện sau khi có bài đầu tiên được chấm." />;
  const n = timeline.length;
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (n - 1));
  const y = (v: number) => T + (1 - v / 10) * (H - T - B);
  const pts = timeline.map((p, i) => ({ ...p, px: x(i), py: y(p.score10) }));
  const avg = pts.map((_, i) => {
    const win = timeline.slice(Math.max(0, i - 2), i + 1);
    return win.reduce((s, p) => s + p.score10, 0) / win.length;
  });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ');
  const avgLine = avg.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const step = Math.max(1, Math.ceil(n / 6));
  const last = pts[n - 1]!;

  return (
    <ChartBox
      w={W}
      h={H}
      tip={tip}
      label={`Biểu đồ điểm ${n} bài gần đây, bài cuối ${fmtScore(last.score10)} điểm`}
      table={{ caption: 'Điểm từng bài', head: ['Ngày', 'Bài', 'Điểm'], rows: timeline.map((p) => [fmtDate(p.date), p.title, fmtScore(p.score10)]) }}
    >
      <rect x={L} y={y(10)} width={W - L - R} height={y(8) - y(10)} className="fill-good-soft" opacity={0.6} />
      {[0, 5, 8, 10].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="stroke-line" strokeWidth={1} strokeDasharray={g === 0 ? undefined : '3 4'} />
          <text x={L - 8} y={y(g) + 4} textAnchor="end" className="fill-muted" fontSize={12}>
            {g}
          </text>
        </g>
      ))}
      {pts.map((p, i) =>
        i % step === 0 || i === n - 1 ? (
          <text key={p.attemptId} x={p.px} y={H - 12} textAnchor="middle" className="fill-muted" fontSize={12}>
            {fmtDateShort(p.date)}
          </text>
        ) : null,
      )}
      {n > 1 && <path d={avgLine} fill="none" className="stroke-muted" strokeWidth={2} strokeDasharray="6 5" />}
      {n > 1 && <path d={line} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinejoin="round" />}
      {pts.map((p) => (
        <circle
          key={p.attemptId}
          cx={p.px}
          cy={p.py}
          r={6}
          className={FILL[scoreColor(p.score10)]}
          stroke="var(--surface)"
          strokeWidth={2}
          onPointerEnter={() => show(p.px, p.py - 10, (
            <>
              <strong>{fmtScore(p.score10)} điểm</strong>
              <br />
              {trunc(p.title, 28)}, {fmtDate(p.date)}
            </>
          ))}
          onPointerLeave={hide}
        />
      ))}
      <text x={last.px} y={last.py - 12} textAnchor="middle" className="fill-ink" fontSize={13} fontWeight={700}>
        {fmtScore(last.score10)}
      </text>
    </ChartBox>
  );
}
