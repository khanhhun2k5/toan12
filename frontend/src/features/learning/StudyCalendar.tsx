// Lịch học theo tuần: thấy được tuần nghỉ, ngày hay học (nhịp lặp lại theo thứ).
import { studyCalendar, type LearningData, WEEKDAYS_SHORT, getLang, monthShort, t } from '@toan12/shared';
import { ChartBox, useTip } from '../../components/charts/common';
import { fmtDayLong } from '../../lib/format';
import { useNoScroll, useSize } from '../../lib/hooks';

const DAYS = WEEKDAYS_SHORT;
const FULL = [t('Thứ hai'), t('Thứ ba'), t('Thứ tư'), t('Thứ năm'), t('Thứ sáu'), t('Thứ bảy'), t('Chủ nhật')];
const L = getLang() === 'en' ? 36 : 26;
const T = 16;
const BAR = 60;

export function StudyCalendar({ data, weeks }: { data: LearningData; weeks: number }) {
  const noScroll = useNoScroll();
  const { ref, width, height } = useSize<HTMLDivElement>(520, 180);
  const W = width || 520;
  const { tip, show, hide } = useTip();
  const fit = Math.max(4, Math.floor((W - L - BAR) / 15));
  const cal = studyCalendar(data, Math.min(weeks, fit));
  const step = Math.min(30, (W - L - BAR) / cal.length);
  const row = noScroll ? Math.min(30, Math.max(9, (height - T - 2) / 7)) : Math.min(24, Math.max(18, step));
  const H = T + 7 * row + 2;
  const byDay = DAYS.map((_, i) => cal.reduce((s, w) => s + w[i]!.attempts + w[i]!.sessions, 0));
  const top = Math.max(1, ...byDay);
  const best = byDay.indexOf(top);
  const gridEnd = L + cal.length * step;
  const barX = gridEnd + 12;
  const attempts = cal.flat().reduce((s, d) => s + d.attempts, 0);
  const sessions = cal.flat().reduce((s, d) => s + d.sessions, 0);
  return (
    <div ref={ref} className="min-w-0 fit:min-h-0 fit:flex-1 fit:basis-0">
      <ChartBox
        w={W}
        h={H}
        tip={tip}
        label={t('{0} tuần gần nhất: {1} buổi học, {2} bài đã nộp', cal.length, sessions, attempts)}
        table={{ caption: t('Hoạt động theo thứ trong tuần'), head: [t('Thứ'), t('Số hoạt động')], rows: FULL.map((d, i) => [d, byDay[i]!]) }}
      >
        {cal.map((w, i) => {
          const month = Number(w[0]!.date.slice(5, 7));
          const fresh = i === 0 || Number(cal[i - 1]![0]!.date.slice(5, 7)) !== month;
          return fresh && (i === 0 ? cal.length < 3 || Number(cal[2]![0]!.date.slice(5, 7)) === month : true) ? (
            <text key={w[0]!.date} x={L + i * step} y={11} className="fill-muted" fontSize={11}>
              {monthShort(month)}
            </text>
          ) : null;
        })}
        {DAYS.map((d, i) => (
          <text key={d} x={L - 8} y={T + i * row + row / 2 + 4} textAnchor="end" className="fill-muted" fontSize={11}>
            {d}
          </text>
        ))}
        {cal.map((w, i) =>
          w.map((d, j) => {
            if (d.future) return null;
            const cx = L + i * step;
            const cy = T + j * row;
            return (
              <g
                key={d.date}
                onPointerEnter={() =>
                  show(cx + step / 2, cy, (
                    <>
                      <strong>{fmtDayLong(d.date)}</strong>
                      <br />
                      {t('{0} buổi học, {1} bài nộp', d.sessions, d.attempts)}
                    </>
                  ))
                }
                onPointerLeave={hide}
              >
                <rect x={cx} y={cy} width={step} height={row} fill="transparent" />
                <rect x={cx + 1.5} y={cy + 1.5} width={step - 3} height={row - 3} rx={3} className={d.attempts ? 'fill-primary' : 'fill-line'} opacity={d.attempts ? Math.min(1, 0.45 + d.attempts * 0.25) : 0.6} />
                {d.sessions > 0 && <circle cx={cx + step / 2} cy={cy + row / 2} r={Math.min(4, step / 4)} className="fill-reward" stroke="var(--surface)" strokeWidth={1.5} />}
              </g>
            );
          }),
        )}
        {byDay.map((v, i) => (
          <g key={i}>
            <rect x={barX} y={T + i * row + row / 2 - 4} width={(v / top) * (BAR - 34)} height={8} rx={3} className={i === best ? 'fill-primary' : 'fill-control'} opacity={i === best ? 1 : 0.55} />
            <text x={barX + (v / top) * (BAR - 34) + 5} y={T + i * row + row / 2 + 4} className="fill-muted" fontSize={11}>
              {v}
            </text>
          </g>
        ))}
      </ChartBox>
    </div>
  );
}

export function CalendarLegend() {
  return (
    <ul className="flex gap-x-2 whitespace-nowrap text-xs text-muted">
      <li className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-primary" aria-hidden />{t(' Bài nộp')}
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-reward" aria-hidden />{t(' Buổi học')}
      </li>
    </ul>
  );
}
