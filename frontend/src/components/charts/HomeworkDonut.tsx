import { STATUS_LABELS, type AssignmentStatus, type StudentStats } from '@toan12/shared';
import { ChartBox, EmptyChart, useTip } from './common';

const ORDER: AssignmentStatus[] = ['submitted', 'late', 'in_progress', 'pending', 'overdue'];
const COLOR: Record<AssignmentStatus, string> = {
  submitted: 'var(--good)',
  late: 'var(--warn)',
  in_progress: 'var(--primary)',
  pending: 'var(--muted)',
  overdue: 'var(--bad)',
};

const W = 200;
const CX = 100;
const CY = 100;
const RAD = 70;
const SW = 26;
const CIRC = 2 * Math.PI * RAD;

/** Vòng tròn trạng thái bài về nhà + chú thích kèm số */
export function HomeworkDonut({ homework }: { homework: StudentStats['homework'] }) {
  const { tip, show, hide } = useTip();
  const total = ORDER.reduce((s, k) => s + (homework[k] ?? 0), 0);
  if (!total) return <EmptyChart title="Chưa có bài về nhà" hint="Khi thầy/cô giao bài về nhà, tình trạng sẽ hiện ở đây." />;
  let acc = 0;
  const segs = ORDER.filter((k) => (homework[k] ?? 0) > 0).map((k) => {
    const v = homework[k];
    const seg = { k, v, off: acc };
    acc += v;
    return seg;
  });
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="w-44 shrink-0">
        <ChartBox
          w={W}
          h={W}
          tip={tip}
          label={`Bài về nhà: tổng ${total} bài`}
          table={{ caption: 'Trạng thái bài về nhà', head: ['Trạng thái', 'Số bài'], rows: ORDER.map((k) => [STATUS_LABELS[k], homework[k] ?? 0]) }}
        >
          <g transform={`rotate(-90 ${CX} ${CY})`}>
            <circle cx={CX} cy={CY} r={RAD} fill="none" className="stroke-line" strokeWidth={SW} />
            {segs.map((s) => {
              const len = (s.v / total) * CIRC;
              return (
                <circle
                  key={s.k}
                  cx={CX}
                  cy={CY}
                  r={RAD}
                  fill="none"
                  stroke={COLOR[s.k]}
                  strokeWidth={SW}
                  strokeDasharray={`${Math.max(0, len - (segs.length > 1 ? 2 : 0))} ${CIRC}`}
                  strokeDashoffset={-(s.off / total) * CIRC}
                  onPointerEnter={() => show(CX, 14, <><strong>{STATUS_LABELS[s.k]}</strong>: {s.v} bài</>)}
                  onPointerLeave={hide}
                />
              );
            })}
          </g>
          <text x={CX} y={CY + 2} textAnchor="middle" className="fill-ink" fontSize={34} fontWeight={700}>
            {total}
          </text>
          <text x={CX} y={CY + 22} textAnchor="middle" className="fill-muted" fontSize={12}>
            bài
          </text>
        </ChartBox>
      </div>
      <ul className="grid gap-2">
        {ORDER.map((k) => (
          <li key={k} className="flex items-center gap-2.5">
            <span className="size-3 rounded-full" style={{ background: COLOR[k] }} aria-hidden />
            <span className="text-muted">{STATUS_LABELS[k]}</span>
            <span className="ml-auto pl-4 font-semibold tnum">{homework[k] ?? 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
