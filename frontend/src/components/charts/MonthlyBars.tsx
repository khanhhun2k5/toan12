import type { StudentStats } from '@toan12/shared';
import { fmtScore } from '../../lib/format';
import { ChartBox, EmptyChart, useTip } from './common';

const W = 640;
const H = 270;
const L = 34;
const R = 40;
const T = 24;
const B = 34;

/** Số buổi học theo tháng (cột, trục trái) và điểm TB (đường, trục phải thang 10) */
export function MonthlyBars({ monthly }: { monthly: StudentStats['monthly'] }) {
  const { tip, show, hide } = useTip();
  const has = monthly.some((m) => m.sessions > 0 || m.avgScore10 !== null);
  if (!monthly.length || !has) return <EmptyChart title="Chưa có buổi học nào" hint="Số buổi học và điểm trung bình theo tháng sẽ hiện ở đây." />;
  const n = monthly.length;
  const maxS = Math.max(4, ...monthly.map((m) => m.sessions));
  const slot = (W - L - R) / n;
  const cx = (i: number) => L + slot * i + slot / 2;
  const ys = (v: number) => T + (1 - v / maxS) * (H - T - B);
  const yp = (v: number) => T + (1 - v / 10) * (H - T - B);
  const bw = Math.min(40, slot * 0.55);
  const withScore = monthly.map((m, i) => ({ m, i })).filter((p) => p.m.avgScore10 !== null);
  const path = withScore.map((p, k) => `${k ? 'L' : 'M'}${cx(p.i).toFixed(1)} ${yp(p.m.avgScore10!).toFixed(1)}`).join(' ');
  const grid = [0, Math.round(maxS / 2), maxS];

  return (
    <div>
      <ChartBox
        w={W}
        h={H}
        tip={tip}
        label="Số buổi học và điểm trung bình theo tháng"
        table={{ caption: 'Buổi học và điểm TB theo tháng', head: ['Tháng', 'Số buổi', 'Điểm TB'], rows: monthly.map((m) => [m.month, m.sessions, m.avgScore10 === null ? 'Chưa có' : fmtScore(m.avgScore10)]) }}
      >
        <text x={L - 22} y={T - 10} className="fill-muted" fontSize={12}>
          Buổi
        </text>
        <text x={W - R + 8} y={T - 10} className="fill-warn" fontSize={12}>
          Điểm TB
        </text>
        {grid.map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={ys(g)} y2={ys(g)} className="stroke-line" strokeDasharray={g === 0 ? undefined : '3 4'} />
            <text x={L - 8} y={ys(g) + 4} textAnchor="end" className="fill-muted" fontSize={12}>
              {g}
            </text>
          </g>
        ))}
        {[0, 5, 10].map((g) => (
          <text key={g} x={W - R + 8} y={yp(g) + 4} className="fill-warn" fontSize={12}>
            {g}
          </text>
        ))}
        {monthly.map((m, i) => {
          const h = ys(0) - ys(m.sessions);
          return (
            <g key={m.month} onPointerEnter={() => show(cx(i), ys(m.sessions) - 4, <><strong>Tháng {Number(m.month.slice(5))}/{m.month.slice(0, 4)}</strong><br />{m.sessions} buổi{m.avgScore10 !== null ? `, điểm TB ${fmtScore(m.avgScore10)}` : ''}</>)} onPointerLeave={hide}>
              <rect x={cx(i) - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
              <rect x={cx(i) - bw / 2} y={ys(m.sessions)} width={bw} height={Math.max(0, h)} rx={6} className="fill-primary" />
              <text x={cx(i)} y={ys(m.sessions) - 6} textAnchor="middle" className="fill-ink" fontSize={13} fontWeight={700}>
                {m.sessions}
              </text>
              <text x={cx(i)} y={H - 12} textAnchor="middle" className="fill-muted" fontSize={12}>
                T{Number(m.month.slice(5))}
              </text>
            </g>
          );
        })}
        {withScore.length > 1 && <path d={path} fill="none" className="stroke-warn" strokeWidth={2.5} strokeLinejoin="round" />}
        {withScore.map((p) => (
          <circle key={p.m.month} cx={cx(p.i)} cy={yp(p.m.avgScore10!)} r={5} className="fill-warn" stroke="var(--surface)" strokeWidth={2} />
        ))}
      </ChartBox>
      <p className="mt-1 flex flex-wrap gap-4 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-primary" aria-hidden /> Số buổi học (trục trái)</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-warn" aria-hidden /> Điểm TB thang 10 (trục phải)</span>
      </p>
    </div>
  );
}
