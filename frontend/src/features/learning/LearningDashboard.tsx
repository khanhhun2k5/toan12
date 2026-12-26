// Dashboard kết quả học tập, dùng chung cho gia sư, học sinh, phụ huynh.
// Mạch đọc: đang ở đâu (dải số liệu, xu hướng) -> mất điểm ở đâu (chủ đề, dạng câu) -> làm gì tiếp (trọng tâm).
// Cả dashboard nằm trong một màn hình; bộ lọc ở dải trái (LearningFilters).
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getLang,
  LEVEL_LABELS,
  TARGET_SCORE,
  averageScore,
  focusTopic,
  learningGaps,
  onTimeRate,
  scoreTrend,
  skillGrid,
  sliceLearning,
  type AssignmentKind,
  type GapRow,
  type LearningData,
  type LearningFact,
  type LearningSlice,
  type QuestionType,
  type Trend,
  t,
} from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDate, fmtPct, fmtScore } from '../../lib/format';
import { Async, Card, Delta, EmptyState, IconTile, LinkButton, SectionTitle, Select, Skeleton, Stat, cx } from '../../components/ui';
import { CalendarCheck, CalendarStats, CaretRight, ChartLine, ChartLineUp, CheckCircle, Files, Flag, Grid, House, Lightning, Target, TrendDown, TrendUp, Minus } from '../../components/icons';
import { Sparkline } from '../../components/charts/Sparkline';
import { Fit, PanelField, Slicer } from '../../components/layout';
import { useClearParams, useMediaQuery, useNoScroll, useParamState } from '../../lib/hooks';
import { ScoreDistribution } from './ScoreDistribution';
import { ScoreTrend, TrendLegend } from './ScoreTrend';
import { CalendarLegend, StudyCalendar } from './StudyCalendar';
import { TYPE_SHORT } from '../../components/QuestionView';
import { topicIcon } from './topicIcon';

export type Viewer = 'tutor' | 'student' | 'parent';
const PERIODS = [
  { value: '30', label: t('30 ngày') },
  { value: '90', label: t('3 tháng') },
  { value: '180', label: t('6 tháng') },
  { value: '365', label: t('12 tháng') },
];
const KINDS: { value: AssignmentKind | 'all'; label: string }[] = [
  { value: 'all', label: t('Tất cả bài') },
  { value: 'homework', label: t('Về nhà') },
  { value: 'classwork', label: t('Trên lớp') },
];
const one = (n: number) => fmtScore(n, 1);

/** Bộ lọc nằm trên địa chỉ: mở một bài rồi quay lại vẫn đúng chỗ đang xem */
export function useLearningFilters() {
  const [ky, setPeriod] = useParamState('ky', '90');
  const [loai, setKind] = useParamState('loai', 'all');
  const [topic, setTopic] = useParamState('cd');
  const clear = useClearParams('ky', 'loai', 'cd');
  const period = PERIODS.some((p) => p.value === ky) ? ky : '90';
  const kind = KINDS.find((k) => k.value === loai)?.value ?? 'all';
  return { period, setPeriod, kind, setKind, topic, setTopic, clear, active: Number(period !== '90') + Number(kind !== 'all') + Number(topic !== '') };
}
const useStats = (studentId: string) => useQuery({ queryKey: ['stats', studentId], queryFn: () => api.stats.student(studentId), enabled: !!studentId });

/** Nội dung dải lọc của dashboard */
export function LearningFilters({ studentId }: { studentId: string }) {
  const f = useLearningFilters();
  const q = useStats(studentId);
  const topics = useMemo(() => (q.data ? learningGaps(sliceLearning(q.data, Number(f.period), f.kind).cur.facts) : []), [q.data, f.period, f.kind]);
  return (
    <>
      <Slicer cols={2} label={t('Kỳ xem')} value={f.period} onChange={f.setPeriod} options={PERIODS} />
      <Slicer label={t('Loại bài')} value={f.kind} onChange={f.setKind} options={KINDS} />
      <PanelField label={t('Chủ đề')}>
        <Select value={topics.some((t) => t.label === f.topic) ? f.topic : ''} onChange={(e) => f.setTopic(e.target.value)}>
          <option value="">{t('Tất cả chủ đề')}</option>
          {topics.map((x) => (
            <option key={x.label} value={x.label}>
              {t(x.label)}
            </option>
          ))}
        </Select>
      </PanelField>
      {q.data && <p className="text-xs leading-relaxed text-muted">{t('Tính đến {0}. Mũi tên so với kỳ liền trước.', fmtDate(q.data.asOf))}</p>}
    </>
  );
}

export function LearningDashboard({ studentId, viewer, resultPath }: { studentId: string; viewer: Viewer; resultPath: (attemptId: string) => string }) {
  const q = useStats(studentId);
  return (
    <Async
      q={q}
      skeleton={
        <div className="grid gap-3 fit:min-h-0 fit:flex-1 fit:grid-rows-[76px_1fr] lg:grid-cols-4" role="status" aria-label={t('Đang tải')}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-19" />
          ))}
          <Skeleton className="h-80 fit:h-full lg:col-span-3" />
          <Skeleton className="h-80 fit:h-full" />
        </div>
      }
      isEmpty={(d) => d.attempts.length === 0 && d.sessions.length === 0}
      empty={<EmptyState icon={<ChartLineUp size={34} aria-hidden />} title={t('Chưa có dữ liệu học tập')} hint={t('Dashboard sẽ hiện sau khi bài đầu tiên được nộp.')} />}
    >
      {(d) => <Board data={d} viewer={viewer} resultPath={resultPath} />}
    </Async>
  );
}

const SWAP = 'inline-flex min-h-7 items-center gap-1 rounded-lg px-1.5 text-sm font-semibold text-primary hover:bg-primary-soft pointer-coarse:-my-2 pointer-coarse:min-h-11';
const CELL = 'flex min-w-0 flex-col fit:min-h-0';

function Board({ data, viewer, resultPath }: { data: LearningData; viewer: Viewer; resultPath: (id: string) => string }) {
  const navigate = useNavigate();
  const { period, kind, topic: picked, setTopic } = useLearningFilters();
  const { cur, prev } = useMemo(() => sliceLearning(data, Number(period), kind), [data, period, kind]);
  const gaps = useMemo(() => learningGaps(cur.facts), [cur]);
  const trend = useMemo(() => scoreTrend(cur.attempts.map((a) => a.score10)), [cur]);
  const topic = gaps.some((g) => g.label === picked) ? picked : null;
  const focus = focusTopic(gaps);
  const onTopic = (t: string | null) => setTopic(t ?? '');
  // Máy tính màn hẹp: hai bảng cạnh nhau sẽ chồng chữ, nên hiện một bảng và nút đổi sang bảng kia
  const fit = useNoScroll();
  const narrow = !useMediaQuery('(min-width: 1280px)') && fit;
  const [table, setTable] = useState<'gap' | 'skill'>('gap');
  const [chart, setChart] = useState<'trend' | 'spread'>('trend');
  const swapChart = narrow && (
    <button type="button" onClick={() => setChart(chart === 'trend' ? 'spread' : 'trend')} className={SWAP}>
      {chart === 'trend' ? t('Xem phân phối điểm') : t('Xem điểm từng bài')} <CaretRight size={14} aria-hidden />
    </button>
  );
  const swap = narrow && (
    <button type="button" onClick={() => setTable(table === 'gap' ? 'skill' : 'gap')} className={SWAP}>
      {table === 'gap' ? t('Xem dạng câu') : t('Xem điểm mất')} <CaretRight size={14} aria-hidden />
    </button>
  );

  return (
    <>
      <Kpis cur={cur} prev={prev} gaps={gaps} kind={kind} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 xl:fit:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] 2xl:fit:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            {(!narrow || chart === 'trend') && (
              <Card className={CELL}>
                <SectionTitle icon={ChartLine} info={t('Đường đậm là xu hướng, tính từ tối đa 12 bài gần nhất trong kỳ, cần ít nhất 5 bài. Đường chấm là mục tiêu {0} điểm.', TARGET_SCORE)} action={swapChart || (!fit && <TrendLegend trend={!!trend} />)}>
                  {t('Điểm từng bài')}
                </SectionTitle>
                <ScoreTrend attempts={cur.attempts} trend={trend} onOpen={(id) => navigate(resultPath(id))} />
              </Card>
            )}
            {(!narrow || chart === 'spread') && (
              <Card className={CELL}>
                <SectionTitle
                  icon={ChartLineUp}
                  info={t('Mỗi cột là số bài có điểm trong khoảng 1 điểm, cột đậm là từ {0} điểm. Hộp phía trên trải từ Q1 tới Q3, vạch cam là trung vị. Q1, Q3 là trung vị của nửa dưới và nửa trên; độ lệch chuẩn cho biết điểm dao động quanh trung bình nhiều hay ít.', TARGET_SCORE)}
                  action={swapChart}
                >
                  {t('Phân phối điểm')}
                </SectionTitle>
                <ScoreDistribution scores={cur.attempts.map((a) => a.score10)} />
              </Card>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 xl:fit:grid-cols-2">
            {(!narrow || table === 'gap') && <GapCard cur={cur} gaps={gaps} focus={focus} topic={topic} onTopic={onTopic} action={swap} />}
            {(!narrow || table === 'skill') && <SkillCard facts={topic ? cur.facts.filter((x) => x.topic === topic) : cur.facts} topic={topic} action={swap} />}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          <FocusCard cur={cur} focus={focus} trend={trend} data={data} viewer={viewer} resultPath={resultPath} onTopic={onTopic} />
          {topic ? (
            <SourceCard cur={cur} topic={topic} resultPath={resultPath} />
          ) : (
            <Card className={cx(CELL, 'fit:flex-1')}>
              <SectionTitle icon={CalendarStats} info={t('Mỗi cột là một tuần. Thanh bên phải là tổng số hoạt động theo thứ.')} action={<CalendarLegend />}>
                {t('Nhịp học')}
              </SectionTitle>
              <StudyCalendar data={data} weeks={Math.max(8, Math.ceil(Number(period) / 7))} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

// ---------- 1. Dải số liệu ----------
function Kpis({ cur, prev, gaps, kind }: { cur: LearningSlice; prev: LearningSlice; gaps: GapRow[]; kind: string }) {
  const avg = averageScore(cur);
  const avgOld = averageScore(prev);
  const hw = onTimeRate(cur);
  const hwOld = onTimeRate(prev);
  const known = gaps.filter((g) => g.enough);
  const passed = known.filter((g) => g.ratio * 10 >= TARGET_SCORE).length;
  const step = (a: number, b: number, k: number) => Math.round((a - b) * k) / k;
  const dAvg = avg !== null && avgOld !== null ? step(avg, avgOld, 10) : null;
  const dHw = hw && hwOld ? step(hw.rate * 100, hwOld.rate * 100, 1) : null;
  const dN = prev.attempts.length ? cur.attempts.length - prev.attempts.length : null;
  const timed = cur.attempts.filter((a) => a.durationSec);
  const minutes = timed.length ? Math.round(timed.reduce((s, a) => s + a.durationSec!, 0) / timed.length / 60) : null;
  return (
    <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat icon={Target} label={t('Điểm trung bình')} value={avg === null ? t('Chưa có') : one(avg)} unit={avg === null ? undefined : '/10'} delta={dAvg !== null && <Delta value={dAvg} text={one(Math.abs(dAvg))} />}>
        {cur.attempts.length > 0 && <Sparkline width={96} values={cur.attempts.slice(-12).map((a) => a.score10)} label={t('Điểm các bài gần nhất')} />}
      </Stat>
      <Stat icon={CalendarCheck} label={t('Nộp đúng hạn')} info={t('Số bài về nhà nộp đúng hạn chia cho số bài đã nộp hoặc đã quá hạn. Bài còn hạn chưa tính. Mũi tên là chênh lệch điểm phần trăm so với kỳ trước.')} value={kind === 'classwork' || !hw ? t('Chưa có') : fmtPct(hw.rate)} hint={kind !== 'classwork' && hw ? t('{0} đúng hạn, {1} trễ, {2} chưa nộp', hw.onTime, hw.late, hw.missed) : undefined} delta={kind !== 'classwork' && dHw !== null && <Delta value={dHw} text={`${Math.abs(dHw)}%`} />}>
        {kind !== 'classwork' && hw && (
          <>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
              {([[hw.onTime, 'bg-primary'], [hw.late, 'bg-reward'], [hw.missed, 'bg-bad']] as const).map(([v, c]) => v > 0 && <span key={c} className={c} style={{ flexGrow: v }} />)}
            </div>
          </>
        )}
      </Stat>
      <Stat icon={Files} label={t('Bài đã nộp')} value={cur.attempts.length} delta={dN !== null && <Delta value={dN} text={String(Math.abs(dN))} />} hint={minutes !== null ? t('Khoảng {0} phút mỗi bài', minutes) : undefined} />
      <Stat icon={Flag} label={t('Chủ đề đạt mục tiêu')} info={t('Chủ đề đúng từ {0}% số điểm trở lên. Chỉ tính chủ đề đã làm ít nhất 3 câu trong kỳ.', TARGET_SCORE * 10)} value={known.length ? passed : t('Chưa có')} unit={known.length ? `/${known.length}` : undefined}>
        {known.length > 0 && (
          <div className="flex gap-1" aria-hidden>
            {known.map((_, i) => (
              <span key={i} className={cx('h-2.5 max-w-8 flex-1 rounded-full', i < passed ? 'bg-primary' : 'bg-line')} />
            ))}
          </div>
        )}
      </Stat>
    </div>
  );
}

// ---------- 2. Trọng tâm: hiện trạng, nguyên nhân, việc tiếp theo ----------
function Step({ icon, tone, children }: { icon: typeof Flag; tone: 'primary' | 'good' | 'warn' | 'bad'; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1 text-sm">{children}</div>
    </li>
  );
}

function FocusCard({ cur, focus, trend, data, viewer, resultPath, onTopic }: { cur: LearningSlice; focus: GapRow | null; trend: Trend | null; data: LearningData; viewer: Viewer; resultPath: (id: string) => string; onTopic: (t: string) => void }) {
  const avg = averageScore(cur);
  const dir = trend?.direction;
  const latest = focus && [...cur.attempts].reverse().find((a) => cur.facts.some((f) => f.attemptId === a.id && f.topic === focus.label && f.lost > 0));
  return (
    <Card className="shrink-0">
      <SectionTitle icon={Lightning}>{t('Trọng tâm')}</SectionTitle>
      {avg === null ? (
        <p className="text-muted">{t('Chưa có bài nào trong kỳ này.')}</p>
      ) : (
        <ol className="grid grid-cols-1 gap-2.5">
          <Step icon={dir === 'up' ? TrendUp : dir === 'down' ? TrendDown : Minus} tone={dir === 'up' ? 'good' : dir === 'down' ? 'bad' : 'primary'}>
            <p className="font-semibold">{dir === 'up' ? t('Điểm đang tăng') : dir === 'down' ? t('Điểm đang giảm') : dir === 'flat' ? t('Điểm đi ngang') : t('Chưa đủ bài để thấy xu hướng')}</p>
            <div className="relative my-1 h-2 rounded-full bg-line" role="img" aria-label={t('Điểm trung bình {0}, mục tiêu {1}', one(avg), TARGET_SCORE)}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${avg * 10}%` }} />
              <span className="absolute -inset-y-0.5 w-1 rounded bg-focus" style={{ left: `${TARGET_SCORE * 10}%` }} />
            </div>
            <p className="text-xs text-muted">{avg >= TARGET_SCORE ? t('Đã đạt mục tiêu {0} điểm', TARGET_SCORE) : t('Còn {0} điểm tới mục tiêu {1}', one(TARGET_SCORE - avg), TARGET_SCORE)}</p>
          </Step>
          <Step icon={focus ? topicIcon(focus.label) : CheckCircle} tone={focus ? 'warn' : 'good'}>
            {focus ? (
              <>
                <p className="truncate">
                  <span className="text-muted">{t('Yếu nhất: ')}</span>
                  <button type="button" onClick={() => onTopic(focus.label)} className="font-semibold text-primary hover:underline phone:-my-3 phone:py-3">
                    {t(focus.label)}
                  </button>
                </p>
                <p className="truncate text-xs text-muted" title={t('{0}/{1} câu chưa trọn điểm', focus.lostCount, focus.count)}>
                  {t('{0} tổng điểm mất, sai {1}/{2} câu', fmtPct(focus.share), focus.lostCount, focus.count)}
                </p>
              </>
            ) : (
              <p className="font-semibold">{t('Không có chủ đề nào dưới mục tiêu')}</p>
            )}
          </Step>
          <li>
            {viewer === 'tutor' ? (
              <LinkButton small variant="primary" className="w-full" to={`/t/quick?student=${data.studentId}${focus ? `&topic=${encodeURIComponent(focus.label)}` : ''}`}>
                <Lightning size={18} aria-hidden /> {focus ? t('Ra đề ôn chủ đề này') : t('Ra đề mới')}
              </LinkButton>
            ) : latest ? (
              <LinkButton small variant="primary" className="w-full" to={`${resultPath(latest.id)}?loc=sai`}>
                <CheckCircle size={18} aria-hidden /> {viewer === 'student' ? t('Xem lại câu sai') : t('Xem câu con làm sai')}
              </LinkButton>
            ) : (
              <p className="text-sm font-semibold">{t('Giữ nhịp học đều đặn')}</p>
            )}
          </li>
        </ol>
      )}
    </Card>
  );
}

// ---------- 3. Điểm mất theo chủ đề, bấm để xem dạng bài ----------
function GapCard({ cur, gaps, focus, topic, onTopic, action }: { action?: ReactNode; cur: LearningSlice; gaps: GapRow[]; focus: GapRow | null; topic: string | null; onTopic: (t: string | null) => void }) {
  const rows = topic ? learningGaps(cur.facts, topic) : gaps;
  const max = Math.max(0.01, ...rows.map((r) => r.lostPoints));
  return (
    <Card className={CELL}>
      <SectionTitle icon={Target} info={t('Điểm mất là số điểm tối đa trừ số điểm đạt được, cộng qua các bài trong kỳ. Cột Đạt là phần trăm điểm đạt được. Mục trên cùng là nơi ôn sẽ lấy lại nhiều điểm nhất.')} action={action}>
        {topic ? t('Điểm mất theo dạng bài') : t('Điểm mất theo chủ đề')}
      </SectionTitle>
      {topic && (
        <nav aria-label={t('Cấp đang xem')} className="-mt-1 flex shrink-0 items-center gap-1 text-sm">
          <button type="button" onClick={() => onTopic(null)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-1.5 font-semibold text-primary hover:bg-primary-soft pointer-coarse:min-h-11">
            <House size={16} aria-hidden />{t(' Tất cả')}
          </button>
          <CaretRight size={14} className="shrink-0 text-muted" aria-hidden />
          <span className="truncate font-semibold">{t(topic)}</span>
        </nav>
      )}
      {rows.length === 0 ? (
        <p className="py-6 text-center text-muted">{t('Chưa có câu nào trong kỳ này.')}</p>
      ) : (
        <Fit items={rows} row={26} head={20} resetKey={topic ?? ''} unit={topic ? t('dạng bài') : t('chủ đề')}>
          {(slice) => (
            <>
            <div className="flex h-5 items-center gap-2 px-1 text-xs text-muted" aria-hidden>
              <span className="flex-1">{topic ? t('Dạng bài') : t('Chủ đề')}</span>
              <span>{t('Điểm mất')}</span>
              <span className="w-10 text-right">{t('Đạt')}</span>
            </div>
            <ul>
              {slice.map((r) => {
                const hot = topic ? r === rows[0] && r.lostPoints > 0 : r.label === focus?.label;
                const I = topicIcon(topic ?? r.label);
                const full = t('{0}: mất {1} điểm, đạt {2} trên {3} câu{4}', r.label, fmtScore(r.lostPoints, 1), fmtPct(r.ratio), r.count, r.enough ? '' : t(', còn ít câu để kết luận'));
                const body = (
                  <>
                    <I size={18} className={cx('shrink-0', hot ? 'text-focus' : 'text-muted')} aria-hidden />
                    <span className="w-[36%] shrink-0 truncate font-medium">{t(r.label)}</span>
                    <span className="h-2.5 min-w-0 flex-1 rounded-full bg-bg">
                      <span className={cx('block h-full rounded-full', hot ? 'bg-focus' : 'bg-primary/55')} style={{ width: `${(r.lostPoints / max) * 100}%` }} />
                    </span>
                    <span className={cx('w-11 shrink-0 text-right font-bold tnum', hot && 'text-focus')}>{fmtScore(r.lostPoints, r.lostPoints < 10 ? 1 : 0)}</span>
                    <span className="w-10 shrink-0 text-right text-xs text-muted tnum">{fmtPct(r.ratio)}</span>
                  </>
                );
                const cls = 'flex h-[26px] w-full items-center gap-2 rounded-lg px-1 text-left text-sm pointer-coarse:h-11';
                return (
                  <li key={r.label} title={full}>
                    {topic ? (
                      <div className={cls}>{body}</div>
                    ) : (
                      <button type="button" onClick={() => onTopic(r.label)} aria-label={t('{0}. Xem theo dạng bài', full)} className={cx(cls, 'transition hover:bg-primary-soft')}>
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            </>
          )}
        </Fit>
      )}
    </Card>
  );
}

/** Các bài có câu mất điểm ở chủ đề đang xem: bấm để mở đúng các câu sai */
function SourceCard({ cur, topic, resultPath }: { cur: LearningSlice; topic: string; resultPath: (id: string) => string }) {
  const sources = cur.attempts
    .map((a) => ({ a, lost: cur.facts.filter((x) => x.attemptId === a.id && x.topic === topic).reduce((s, x) => s + x.lost, 0) }))
    .filter((x) => x.lost > 0)
    .reverse();
  return (
    <Card className={cx(CELL, 'fit:flex-1')}>
      <SectionTitle icon={Files}>{t('Bài có câu mất điểm')}</SectionTitle>
      {sources.length === 0 ? (
        <p className="text-sm text-muted">{t('Chủ đề này chưa mất điểm.')}</p>
      ) : (
        <Fit items={sources} row={42} resetKey={topic} unit={t('bài')}>
          {(slice) => (
            <ul>
              {slice.map(({ a, lost }) => (
                <li key={a.id}>
                  <Link to={`${resultPath(a.id)}?loc=sai`} title={a.title} className="flex h-[42px] items-center gap-2 rounded-lg px-1 text-sm hover:bg-primary-soft">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium leading-tight">{a.title}</span>
                      <span className="block text-xs text-muted">
                        {t('{0} câu, {1}', lost, fmtDate(a.date))}
                      </span>
                    </span>
                    <CaretRight size={16} className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Fit>
      )}
    </Card>
  );
}

// ---------- 4. Dạng câu x mức độ ----------
function SkillCard({ facts, topic, action }: { action?: ReactNode; facts: LearningFact[]; topic: string | null }) {
  const cells = skillGrid(facts);
  const solid = cells.filter((c) => c.ratio !== null && c.count >= 3);
  const weakest = solid.length > 1 ? solid.reduce((a, b) => (b.ratio! < a.ratio! ? b : a)) : null;
  return (
    <Card className={CELL}>
      <SectionTitle icon={Grid} info={t('Mỗi ô là phần trăm số điểm đạt được. Màu càng đậm là càng chắc. Ô viền cam là chỗ yếu nhất có từ 3 câu trở lên.')} action={action}>
        {t('Dạng câu và mức độ')}{topic && <span className="sr-only">{t(', chủ đề {0}', t(topic))}</span>}
      </SectionTitle>
      <div className="relative fit:min-h-0 fit:flex-1">
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-center text-sm fit:absolute fit:inset-0 fit:h-full">
        <thead>
          <tr>
            <th className="w-24 short:w-20">
              <span className="sr-only">{t('Dạng câu')}</span>
            </th>
            {([1, 2, 3, 4] as const).map((l) => (
              <th key={l} scope="col" className="h-5 text-xs font-medium leading-tight text-muted">
                {LEVEL_LABELS[l]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['mcq', 'tf', 'short'] as QuestionType[]).map((ty) => (
            <tr key={ty}>
              <th scope="row" className="pr-1 text-left font-medium leading-tight short:text-xs">
                {TYPE_SHORT[ty]}
              </th>
              {cells
                .filter((c) => c.type === ty)
                .map((c) => (
                  <td
                    key={c.level}
                    className={cx('h-12 rounded-lg leading-none fit:h-auto', c === weakest && 'outline-2 -outline-offset-2 outline-focus')}
                    style={{ background: c.ratio === null ? 'var(--bg)' : `color-mix(in srgb, var(--primary) ${Math.round(6 + c.ratio * 36)}%, var(--surface))` }}
                  >
                    {c.ratio === null ? (
                      <span className="text-muted">
                        <Minus size={16} className="mx-auto" aria-hidden />
                        <span className="sr-only">{t('Chưa làm')}</span>
                      </span>
                    ) : (
                      <>
                        <span className="block text-sm font-bold tnum">{fmtPct(c.ratio)}</span>
                        <span className="mt-0.5 block text-xs short:hidden">{getLang() === 'en' ? `${c.count} Qs` : t('{0} câu', c.count)}</span>
                      </>
                    )}
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </Card>
  );
}
