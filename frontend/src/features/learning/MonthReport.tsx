// Tình hình học tập một tháng trong báo cáo gửi phụ huynh. Màu cố định (nền trắng) để ảnh và bản in giống nhau.
// Chia cột theo bề ngang tờ báo cáo (@lg:), không theo màn hình; cột luôn là minmax(0,1fr) để chữ dài không đẩy khung ra ngoài lề.
import type { ReactNode } from 'react';
import { TARGET_SCORE, averageScore, focusTopic, learningGaps, monthLearning, onTimeRate, scoreSummary, type LearningAttempt, type LearningData, t } from '@toan12/shared';
import { fmtDate, fmtPct, fmtScore } from '../../lib/format';
import { Histogram, summaryRows } from './ScoreDistribution';
import { ArrowDown, ArrowUp, CheckCircle, ClipboardText, Star, Target, type Icon } from '../../components/icons';

const BLUE = '#1d4ed8';
const FAINT = '#93b4f5';
const FOCUS = '#bd4b00';
const GREY = '#525252';
const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

export function MonthReport({ data, month }: { data: LearningData; month: string }) {
  const { cur, prev, recent, quarter } = monthLearning(data, month);
  const avg = averageScore(cur);
  const before = averageScore(prev);
  const onTime = onTimeRate(cur);
  const mood = mean(cur.sessions.flatMap((s) => (s.rating === null ? [] : [s.rating])));
  const gaps = learningGaps(cur.facts);
  const focus = focusTopic(gaps);
  const topics = gaps.slice(0, 6); // mất nhiều điểm nhất lên trước
  const spread = quarter.map((a) => a.score10);
  const stats = scoreSummary(spread);
  const inMonth = new Set(cur.attempts.map((a) => a.id));
  return (
    <section className="mb-6">
      <h2 className="mb-2 break-after-avoid text-lg font-bold">{t('Tình hình học tập')}</h2>
      <dl className="print-avoid grid grid-cols-2 gap-3 @lg:grid-cols-4">
        <Tile icon={Target} label={t('Điểm trung bình')} value={avg === null ? t('Chưa có') : `${fmtScore(avg, 1)}/10`} delta={avg !== null && before !== null ? avg - before : null} />
        <Tile icon={ClipboardText} label={t('Bài đã nộp')} value={String(cur.attempts.length)} />
        <Tile icon={CheckCircle} label={t('Nộp đúng hạn')} value={onTime ? `${onTime.onTime}/${onTime.total}` : t('Chưa có')} />
        <Tile icon={Star} label={t('Tinh thần')} value={mood === null ? t('Chưa có') : `${fmtScore(mood, 1)}/5`} />
      </dl>
      {recent.length > 0 && (
        <div className="print-avoid mt-3 grid grid-cols-1 gap-3 @lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Panel title={t('Điểm các bài gần đây')}>
            <Scores list={recent} inMonth={inMonth} />
          </Panel>
          <Panel title={t('Kết quả theo chủ đề trong tháng')}>
            {topics.length ? (
              <ul className="grid grid-cols-1 gap-2 text-[13px]">
                {topics.map((g) => (
                  <li key={g.label}>
                    <div className="flex items-end justify-between gap-2 leading-[1.35]">
                      <span className="min-w-0 break-words">{t(g.label)}</span>
                      <b className="tnum">{fmtPct(g.ratio)}</b>
                    </div>
                    <div className="mt-0.5 h-2 rounded-full bg-neutral-200">
                      <div className="h-2 rounded-full" style={{ width: fmtPct(g.ratio), background: g === focus ? FOCUS : BLUE }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-neutral-600">{t('Tháng này chưa có bài nào được chấm.')}</p>
            )}
          </Panel>
        </div>
      )}
      {stats && stats.count >= 3 && (
        <div className="print-avoid mt-3 grid grid-cols-1 gap-3 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <Panel title={t('Phân phối điểm 3 tháng gần đây')}>
            <svg viewBox="0 0 280 130" width="100%" role="img" aria-label={t('Phân phối điểm của {0} bài, trung vị {1}', stats.count, fmtScore(stats.median))}>
              <Histogram scores={spread} w={280} h={130} colors={{ low: FAINT, high: BLUE, axis: GREY, text: '#171717', mark: FOCUS }} />
            </svg>
          </Panel>
          <Panel title={t('Số đặc trưng của {0} bài', stats.count)}>
            <dl className="grid grid-cols-2 gap-x-5 text-[13px]">
              {summaryRows(stats).map((r) => (
                <div key={r.label} className="flex items-baseline justify-between gap-2 border-b border-neutral-200 py-0.5">
                  <dt className="text-neutral-600">{r.label}</dt>
                  <dd className="font-bold tnum">{r.value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      )}
      {focus && (
        <p className="print-avoid mt-3 break-words rounded-xl border-l-4 bg-neutral-100 px-4 py-2 text-sm" style={{ borderColor: FOCUS }}>
          {t('Nên ôn thêm: ')}<b>{t(focus.label)}</b>{t(', phần em đang mất nhiều điểm (đạt {0}).', fmtPct(focus.ratio))}
        </p>
      )}
    </section>
  );
}

function Tile({ icon: I, label, value, delta }: { icon: Icon; label: string; value: string; delta?: number | null }) {
  const d = delta ? Math.round(delta * 10) / 10 : 0;
  const Arrow = d > 0 ? ArrowUp : ArrowDown;
  return (
    <div className="min-w-0 rounded-xl border border-neutral-300 px-3 py-2">
      <dt className="flex items-center gap-1 text-xs text-neutral-600">
        <I size={15} className="shrink-0 text-blue-700" aria-hidden /> {label}
      </dt>
      <dd className="text-xl font-bold tnum">{value}</dd>
      {d !== 0 && (
        <dd className="flex items-center gap-0.5 text-xs text-neutral-600">
          <Arrow size={13} weight="bold" aria-hidden />{t(' {0} {1} so với tháng trước', d > 0 ? t('Tăng') : t('Giảm'), fmtScore(Math.abs(d), 1))}
        </dd>
      )}
    </div>
  );
}

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="min-w-0 rounded-xl border border-neutral-300 p-3">
    <h3 className="mb-2 text-sm font-semibold">{title}</h3>
    {children}
  </div>
);

/** Bài trong tháng tô đậm, bài các tháng trước tô nhạt để thấy mạch điểm */
function Scores({ list, inMonth }: { list: LearningAttempt[]; inMonth: Set<string> }) {
  const [W, H, L, R, T, B] = [360, 170, 20, 14, 18, 20];
  const n = list.length;
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + 14 + (i * (W - L - R - 28)) / (n - 1));
  const y = (v: number) => T + (1 - v / 10) * (H - T - B);
  const every = Math.ceil(n / 5);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t('Điểm {0} bài gần đây: {1}', n, list.map((a) => fmtScore(a.score10, 1)).join('; '))}>
        {[0, 5, 10].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="#d4d4d4" />
            <text x={L - 5} y={y(g) + 4} textAnchor="end" fontSize={11} fill={GREY}>
              {g}
            </text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(TARGET_SCORE)} y2={y(TARGET_SCORE)} stroke={FOCUS} strokeWidth={1.3} strokeDasharray="2 4" />
        <polyline points={list.map((a, i) => `${x(i)},${y(a.score10)}`).join(' ')} fill="none" stroke={FAINT} strokeWidth={2} strokeLinejoin="round" />
        {list.map((a, i) => (
          <g key={a.id}>
            <circle cx={x(i)} cy={y(a.score10)} r={4.5} fill={inMonth.has(a.id) ? BLUE : FAINT} stroke="#ffffff" strokeWidth={1.5} />
            <text x={x(i)} y={y(a.score10) - 8} textAnchor="middle" fontSize={11} fontWeight={600} fill="#171717" stroke="#ffffff" strokeWidth={3} paintOrder="stroke">
              {fmtScore(a.score10, 1)}
            </text>
            {(n - 1 - i) % every === 0 && (
              <text x={x(i)} y={H - 4} textAnchor="middle" fontSize={10.5} fill={GREY}>
                {fmtDate(a.date).slice(0, 5)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-neutral-600">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-full" style={{ background: BLUE }} />{t(' Trong tháng')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-full" style={{ background: FAINT }} />{t(' Trước đó')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-4 border-t-2 border-dotted" style={{ borderColor: FOCUS }} />{t(' Mục tiêu {0}', TARGET_SCORE)}
        </span>
      </p>
    </>
  );
}
