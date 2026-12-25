// Điểm từng bài và đường xu hướng, vẽ vừa khít khung chứa.
import type { PointerEvent } from 'react';
import { TARGET_SCORE, type LearningAttempt, type Trend, t } from '@toan12/shared';
import { ChartBox, EmptyChart, trunc, useTip } from '../../components/charts/common';
import { fmtDate, fmtScore } from '../../lib/format';
import { useNoScroll, useSize } from '../../lib/hooks';

const L = 26;
const R = 12;
const T = 20;
const B = 22;

export function ScoreTrend({ attempts, trend, onOpen }: { attempts: LearningAttempt[]; trend: Trend | null; onOpen: (attemptId: string) => void }) {
  const fit = useNoScroll();
  const { ref, width, height } = useSize<HTMLDivElement>(640, 220);
  const W = width || 640;
  const H = fit ? Math.max(90, height) : 220;
  const { tip, show, hide } = useTip();
  if (!attempts.length) return <EmptyChart title={t('Chưa có điểm trong kỳ này')} hint={t('Chọn kỳ dài hơn, hoặc chờ bài đầu tiên được nộp.')} />;

  const n = attempts.length;
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + 10 + (i * (W - L - R - 20)) / (n - 1));
  const y = (v: number) => T + (1 - v / 10) * (H - T - B);
  const path = (p: [number, number][]) => p.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const last = attempts[n - 1]!;
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(W / 100))));
  const dot = n > 40 ? 3 : 4.5;

  const nearest = (e: { clientX: number; currentTarget: Element }) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    return best;
  };
  const hover = (i: number) => {
    const a = attempts[i]!;
    show(x(i), y(a.score10) - 12, (
      <>
        <strong>{t('{0} điểm', fmtScore(a.score10))}</strong>
        <br />
        {trunc(a.title, 30)}
        <br />
        {t('{0}, bấm để xem bài', fmtDate(a.date))}
      </>
    ));
  };

  return (
    <div ref={ref} className="min-w-0 fit:min-h-0 fit:flex-1 fit:basis-0">
      <ChartBox
        w={W}
        h={H}
        tip={tip}
        label={t('Điểm {0} bài trong kỳ, bài mới nhất {1} điểm', n, fmtScore(last.score10))}
        table={{
          caption: t('Điểm từng bài'),
          head: [t('Ngày'), t('Bài'), t('Điểm')],
          rows: attempts.map((a) => [fmtDate(a.date), a.title, fmtScore(a.score10)]),
        }}
      >
        {[0, 5, 10].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="stroke-line" />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" className="fill-muted" fontSize={12}>
              {g}
            </text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(TARGET_SCORE)} y2={y(TARGET_SCORE)} className="stroke-focus" strokeWidth={1.5} strokeDasharray="2 4" />
        <text x={L - 8} y={y(TARGET_SCORE) + 4} textAnchor="end" className="fill-focus" fontSize={12} fontWeight={700}>
          {TARGET_SCORE}
        </text>
        {attempts.map((a, i) =>
          (n - 1 - i) % every === 0 ? (
            <text key={a.id} x={x(i)} y={H - 5} textAnchor={n > 1 && i === n - 1 ? 'end' : x(i) < L + 40 ? 'start' : 'middle'} className="fill-muted" fontSize={12}>
              {fmtDate(a.date)}
            </text>
          ) : null,
        )}
        <path d={path(attempts.map((a, i): [number, number] => [i, a.score10]))} fill="none" className="stroke-primary" strokeWidth={1.5} strokeOpacity={0.45} strokeLinejoin="round" />
        {trend && <path d={path(trend.fitted.map((v, k): [number, number] => [trend.from + k, v]))} fill="none" className="stroke-primary" strokeWidth={3} strokeLinecap="round" />}
        {attempts.map((a, i) => (
          <circle key={a.id} cx={x(i)} cy={y(a.score10)} r={i === n - 1 ? 6.5 : dot} className="fill-primary" stroke="var(--surface)" strokeWidth={2} />
        ))}
        <text x={x(n - 1)} y={y(last.score10) - 13} textAnchor="middle" className="fill-ink" fontSize={15} fontWeight={700} stroke="var(--surface)" strokeWidth={4} paintOrder="stroke">
          {fmtScore(last.score10, 1)}
        </text>
        <rect
          x={L}
          y={0}
          width={W - L}
          height={H}
          fill="transparent"
          className="cursor-pointer"
          onPointerMove={(e: PointerEvent<SVGRectElement>) => hover(nearest({ clientX: e.clientX, currentTarget: e.currentTarget.ownerSVGElement! }))}
          onPointerLeave={hide}
          onClick={(e) => {
            const i = nearest({ clientX: e.clientX, currentTarget: e.currentTarget.ownerSVGElement! });
            // Màn hình chạm: chạm chỉ hiện chú thích, mở bài bằng danh sách bên dưới
            if ((e.nativeEvent as unknown as { pointerType?: string }).pointerType === 'touch') hover(i);
            else if (attempts[i]) onOpen(attempts[i]!.id);
          }}
        />
      </ChartBox>
    </div>
  );
}

/** Chú thích, đặt cạnh tên biểu đồ để không tốn thêm hàng */
export function TrendLegend({ trend }: { trend: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-primary" aria-hidden />{t(' Điểm từng bài')}
      </li>
      {trend && (
        <li className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-5 rounded bg-primary" aria-hidden />{t(' Xu hướng')}
        </li>
      )}
      <li className="inline-flex items-center gap-1.5">
        <span className="w-5 border-t-2 border-dotted border-focus" aria-hidden />{t(' Mục tiêu {0}', TARGET_SCORE)}
      </li>
    </ul>
  );
}
