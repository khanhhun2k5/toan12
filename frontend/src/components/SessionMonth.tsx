// Buổi học theo tháng: lịch cả tháng bên trái, chi tiết ngày đang chọn bên phải. Điện thoại dùng danh sách thẻ.
// Cột của thứ có dạy rộng hơn; ngày nghỉ chỉ còn con số để mắt không phải đọc ô trống.
import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { WEEKDAYS_SHORT, planOf, nearestTeachingDate, teachingOn, vnDate, weekdayOf, weeksOf, type Session, type TeachingDay, locale, t } from '@toan12/shared';
import { firstName, fmtDayLong, fmtYmd } from '../lib/format';
import { useNoScroll, useSize } from '../lib/hooks';
import { CalendarBlank, CalendarCheck, CalendarStats, Clock, Plus, Star, WarningCircle, XCircle } from './icons';
import { Stars } from './lists';
import { FILL_SCROLL } from './layout';
import { Button, Card, Chip, EmptyState, Stat, cx } from './ui';

/** Lịch cố định của gia sư: ngày sắp dạy, ngày đã qua mà chưa ghi. Phụ huynh và học sinh không có phần này. */
export interface SessionPlan {
  days: TeachingDay[];
  /** Ngày đã có buổi học (kể cả buổi đang bị bộ lọc ẩn) */
  busy: ReadonlySet<string>;
  onAdd: (date: string, cancelled?: boolean) => void;
}

export interface PickedDay {
  date: string;
  id?: string;
}

const LINE = 22; // chiều cao một buổi viết một dòng
const LINE2 = 42; // hai dòng: tên và giờ, chủ đề

interface Props {
  month: string;
  sessions: Session[];
  showStudent?: boolean;
  /** Gia sư: thay phần đọc bằng khung sửa trực tiếp. Gọi `keep` trước khi đổi ngày để lịch vẫn theo đúng buổi đang sửa. */
  editor?: (s: Session, keep: () => void) => ReactNode;
  empty?: ReactNode;
  stats?: ReactNode;
  plan?: SessionPlan;
  /** Trang tự giữ ngày đang chọn. `empty`: ngày này chưa có buổi nào (tính cả buổi bị bộ lọc ẩn). */
  picked?: PickedDay | null;
  onPicked?: (p: PickedDay, empty: boolean) => void;
  /** Nội dung thay cho phần chi tiết ngày ở khung bên phải (điện thoại: dưới lịch) */
  side?: ReactNode;
  /** Ngày mà `side` đang nói tới, được tô trên lịch */
  sideDate?: string;
  /** Màu của từng học sinh (trùng với chấm màu trong bộ lọc) */
  colorOf?: (studentId: string) => string;
}

export function SessionMonth({ month, sessions, showStudent, editor, empty, stats, plan, picked: given, onPicked, side, sideDate, colorOf = () => 'var(--primary)' }: Props) {
  const fit = useNoScroll();
  const [own, setOwn] = useState<PickedDay | null>(null);
  const picked = onPicked ? given : own;
  const setPicked = (p: PickedDay) => (onPicked ? onPicked(p, !sessions.some((s) => s.date === p.date) && !plan?.busy.has(p.date)) : setOwn(p));
  const today = vnDate();
  const sorted = useMemo(() => [...sessions].sort((a, b) => (a.date + (a.startTime ?? '')).localeCompare(b.date + (b.startTime ?? ''))), [sessions]);
  const weeks = weeksOf(month);
  const latest = [...sorted].reverse().find((s) => s.date <= today) ?? sorted[0];
  // Buổi đang chọn vừa được đổi ngày thì đi theo buổi đó.
  // Đổi tháng thì ngày đang chọn không còn trên lịch: quay về buổi gần nhất của tháng đó
  const kept = sorted.find((s) => s.id === picked?.id && s.date.startsWith(month));
  const at = (sideDate?.startsWith(month) ? sideDate : undefined) ?? kept?.date ?? (picked?.date.startsWith(month) ? picked.date : (latest?.date ?? null));
  const sameDay = sorted.filter((s) => s.date === at);
  const cur = sameDay.find((s) => s.id === picked?.id) ?? sameDay[0];
  const keep = (s: Session) => () => setPicked({ date: s.date, id: s.id });
  const state = (d: string) => (plan ? planOf(plan.days, plan.busy, d, today) : null);
  const missing = weeks.flat().filter((d): d is string => !!d && state(d) === 'missing');
  const dayTabs = sameDay.length > 1 && (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Các buổi trong ngày')}>
      {sameDay.map((s) => (
        <button key={s.id} type="button" aria-pressed={s.id === cur?.id} title={s.studentName} onClick={() => setPicked({ date: s.date, id: s.id })} className={cx('inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 pointer-coarse:min-h-11 text-[13px] font-medium', s.id === cur?.id ? 'border-primary bg-primary-soft text-primary' : 'border-control hover:bg-primary-soft')}>
          <Dot color={colorOf(s.studentId)} />
          {showStudent ? firstName(s.studentName) : t(s.topic)} {s.startTime}
        </button>
      ))}
    </div>
  );
  const noSessions = empty ?? <EmptyState icon={<CalendarBlank size={34} aria-hidden />} title={t('Tháng này chưa có buổi học')} hint={t('Chọn tháng khác để xem.')} />;

  return (
    <>
      {stats ?? <MonthStats sorted={sorted} plan={plan} missing={missing.length} today={today} />}
      {!fit ? (
        <>
          <PhoneGrid weeks={weeks} sorted={sorted} plan={plan} state={state} at={at} today={today} colorOf={colorOf} onPick={(date) => setPicked({ date })} />
          {side ? (
            <Card raised={false} className="grid gap-2 !p-3">{side}</Card>
          ) : sameDay.length > 0 ? (
            <section className="grid gap-2" aria-live="polite">
              {!editor && <h2 className="font-semibold">{fmtDayLong(at!)}</h2>}
              {editor && dayTabs}
              {editor && cur && (
                <Card raised={false} className="!p-3">
                  {editor(cur, keep(cur))}
                </Card>
              )}
              {!editor && sameDay.map((s) => (
                <Card key={s.id} raised={false} className="grid gap-2 !p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    {showStudent && <Dot color={colorOf(s.studentId)} />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{showStudent ? s.studentName : t(s.topic || 'Buổi học')}</p>
                      <p className="text-[13px] text-muted tnum">{[s.startTime, t('{0} phút', s.durationMin)].filter(Boolean).join(', ')}</p>
                    </div>
                    {s.status === 'cancelled' ? <Chip tone="bad">{t('Đã huỷ')}</Chip> : <Stars value={s.rating} />}
                  </div>
                  {showStudent && <Part label={t('Chủ đề')}>{t(s.topic)}</Part>}
                  <Part label={t('Nội dung đã dạy')}>{s.content}</Part>
                  <Part label={t('Nhận xét')}>{s.tutorNote}</Part>
                </Card>
              ))}
            </section>
          ) : plan && at ? (
            <EmptyDay date={at} state={state(at)} today={today} plan={plan} hidden={plan.busy.has(at)} />
          ) : (
            noSessions
          )}
        </>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)] gap-3">
          <Card className="flex min-h-0 flex-col !p-2.5">
            <MonthGrid weeks={weeks} sorted={sorted} plan={plan} state={state} at={at} curId={side ? undefined : cur?.id} today={today} showStudent={showStudent} colorOf={colorOf} onPick={(date, id) => setPicked({ date, id })} />
          </Card>
          {side ? (
            <Card className="flex min-h-0 flex-col gap-2 overflow-y-auto">{side}</Card>
          ) : cur ? (
            <Card className="flex min-h-0 flex-col gap-2">
              {!editor && <h2 className="font-semibold">{fmtDayLong(cur.date)}</h2>}
              {dayTabs}
              {editor ? editor(cur, keep(cur)) : <div className={cx(FILL_SCROLL, 'grid content-start gap-2.5')}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {showStudent && <span className="font-semibold">{cur.studentName}</span>}
                  <span className="inline-flex items-center gap-1 text-sm text-muted">
                    <Clock size={16} aria-hidden />{t(' {0}{1} phút', cur.startTime ? `${cur.startTime}, ` : '', cur.durationMin)}
                  </span>
                  <Stars value={cur.rating} />
                  {cur.status === 'cancelled' && <Chip tone="bad">{t('Đã huỷ')}</Chip>}
                </div>
                <Part label={t('Chủ đề')}>{t(cur.topic)}</Part>
                <Part label={t('Nội dung đã dạy')}>{cur.content}</Part>
                <Part label={t('Nhận xét')}>{cur.tutorNote}</Part>
              </div>}
            </Card>
          ) : plan && at ? (
            <EmptyDay date={at} state={state(at)} today={today} plan={plan} hidden={plan.busy.has(at)} />
          ) : (
            <div>{noSessions}</div>
          )}
        </div>
      )}
    </>
  );
}

const Dot = ({ color }: { color: string }) => <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />;

function MonthStats({ sorted, plan, missing, today }: { sorted: Session[]; plan?: SessionPlan; missing: number; today: string }) {
  const done = sorted.filter((s) => s.status === 'done');
  const rated = done.filter((s) => s.rating);
  const hours = done.reduce((n, s) => n + s.durationMin, 0) / 60;
  const mood = rated.length ? rated.reduce((n, s) => n + s.rating!, 0) / rated.length : null;
  const vi = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const cancelled = sorted.length - done.length;
  const next = plan && nearestTeachingDate(plan.days, today);
  return (
    // Điện thoại: lịch lên trước, số liệu xuống cuối trang
    <div className="grid shrink-0 grid-cols-2 gap-3 phone:order-last lg:grid-cols-4">
      <Stat icon={CalendarCheck} label={plan ? t('Đã học {0} giờ', vi(hours)) : t('Buổi đã học')} value={done.length} unit={plan ? t(' buổi') : undefined} />
      {plan ? (
        <>
          <Stat icon={CalendarStats} label={next ? [t('Buổi tới:'), WEEKDAYS_SHORT[weekdayOf(next) - 1], teachingOn(plan.days, next)?.time].filter(Boolean).join(' ') : t('Buổi tới')} value={<span className="text-base min-[1200px]:text-2xl">{!next ? t('Chưa đặt lịch') : next === today ? t('Hôm nay') : fmtYmd(next)}</span>} />
          <Stat icon={WarningCircle} tone={missing ? 'warn' : undefined} label={t('Buổi chưa ghi')} value={missing} info={t('Ngày trong lịch cố định đã qua mà chưa có buổi học nào, tính trong 14 ngày gần đây của tháng đang xem.')} />
        </>
      ) : (
        <Stat icon={Clock} label={t('Tổng thời gian')} value={vi(hours)} unit={t(' giờ')} />
      )}
      <Stat icon={Star} label={t('Tinh thần trung bình')} value={mood === null ? t('Chưa có') : vi(mood)} unit={mood === null ? undefined : '/5'} />
      {!plan && <Stat icon={XCircle} label={t('Buổi đã huỷ')} value={cancelled} />}
    </div>
  );
}

function MonthGrid({ weeks, sorted, plan, state, at, curId, today, showStudent, colorOf, onPick }: { weeks: (string | null)[][]; sorted: Session[]; plan?: SessionPlan; state: (d: string) => 'missing' | 'planned' | null; at: string | null; curId?: string; today: string; showStudent?: boolean; colorOf: (id: string) => string; onPick: (date: string, id?: string) => void }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const byDate = new Map<string, Session[]>();
  for (const s of sorted) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  const fixed = new Set(plan?.days.map((d) => d.day));
  const used = new Set(sorted.map((s) => weekdayOf(s.date)));
  // Thứ cố định rộng nhất, thứ có buổi dạy bù rộng vừa, thứ nghỉ hẹp
  const weight = WEEKDAYS_SHORT.map((_, i) => (fixed.has(i + 1) ? 3 : used.has(i + 1) ? 2.4 : 1));
  const total = weight.reduce((a, b) => a + b, 0);
  const columns = { gridTemplateColumns: weight.map((w) => `minmax(0, ${w}fr)`).join(' ') };
  const rowH = height / weeks.length - 7;
  const most = Math.max(1, ...[...byDate.values()].map((l) => l.length));
  const two = rowH >= most * LINE2;
  const room = Math.max(1, Math.floor(rowH / (two ? LINE2 : LINE)));
  return (
    <>
      <div className="grid pb-1.5 text-center text-sm" style={columns} aria-hidden>
        {WEEKDAYS_SHORT.map((d, i) => (
          <span key={d} className={fixed.has(i + 1) ? 'font-bold text-primary' : 'font-medium text-muted'}>
            {d}
          </span>
        ))}
      </div>
      <div ref={ref} className="grid min-h-0 flex-1 auto-rows-fr overflow-hidden rounded-xl border border-line">
        {weeks.map((w, i) => (
          <div key={i} className={cx('grid min-h-0', i > 0 && 'border-t border-line')} style={columns}>
            {w.map((d, j) => {
              const edge = j > 0 && 'border-l border-line';
              if (!d) return <span key={j} className={cx('bg-bg', edge)} />;
              const list = byDate.get(d) ?? [];
              const st = state(d);
              const wide = (width * weight[j]!) / total >= 128;
              const fits = list.length > room ? room - 1 : list.length;
              const time = plan && teachingOn(plan.days, d)?.time;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!plan && !list.length}
                  aria-pressed={at === d}
                  aria-current={d === today ? 'date' : undefined}
                  aria-label={`${fmtDayLong(d)}, ${list.length ? t('{0} buổi học: {1}', list.length, list.map((s) => (showStudent ? s.studentName : s.topic)).join(', ')) : st === 'missing' ? t('chưa ghi buổi học') : st === 'planned' ? t('lịch dạy') : t('không có buổi học')}`}
                  onClick={(e: MouseEvent<HTMLElement>) => onPick(d, (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id)}
                  className={cx(
                    'flex min-h-0 min-w-0 items-start gap-1 overflow-hidden p-1 text-left text-[13px] -outline-offset-2 transition-colors',
                    edge,
                    at === d ? 'bg-primary-soft inset-ring-2 inset-ring-primary' : 'enabled:hover:bg-primary-soft/60',
                  )}
                >
                  <span className={cx('inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] tnum', d === today ? 'bg-primary font-bold text-on-primary' : list.length || st ? 'font-semibold' : 'text-muted')}>{Number(d.slice(8))}</span>
                  <span className="grid min-w-0 flex-1 content-start gap-0.5">
                    {list.slice(0, fits).map((s) => (
                      <Entry key={s.id} s={s} two={two} wide={wide} on={at === d && curId === s.id} name={showStudent ? firstName(s.studentName) : t(s.topic || 'Buổi học')} color={colorOf(s.studentId)} sub={showStudent ? t(s.topic) : ''} />
                    ))}
                    {list.length > fits && <span className="truncate px-1 text-xs font-semibold leading-[22px] text-primary">{fits ? t('+{0} buổi', list.length - fits) : t('{0} buổi', list.length)}</span>}
                    {st && (
                      <span className={cx('truncate rounded-md border border-dashed px-1.5 text-xs font-medium leading-5', st === 'missing' ? 'border-warn bg-warn-soft text-warn' : 'border-control text-muted')}>
                        {st === 'missing' ? t('Chưa ghi') : wide || !time ? t('Lịch dạy{0}', time ? ` ${time}` : '') : time}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

/** Lịch thu gọn cho điện thoại: mỗi buổi một chấm màu, bấm vào ngày để xem chi tiết bên dưới */
function PhoneGrid({ weeks, sorted, plan, state, at, today, colorOf, onPick }: { weeks: (string | null)[][]; sorted: Session[]; plan?: SessionPlan; state: (d: string) => 'missing' | 'planned' | null; at: string | null; today: string; colorOf: (id: string) => string; onPick: (date: string) => void }) {
  const fixed = new Set(plan?.days.map((d) => d.day));
  return (
    <Card className="!p-2">
      <div className="grid grid-cols-7 pb-1 text-center text-[13px]" aria-hidden>
        {WEEKDAYS_SHORT.map((d, i) => (
          <span key={d} className={fixed.has(i + 1) ? 'font-bold text-primary' : 'font-medium text-muted'}>
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {weeks.flat().map((d, i) => {
          if (!d) return <span key={i} />;
          const list = sorted.filter((s) => s.date === d);
          const st = state(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!plan && !list.length}
              aria-pressed={at === d}
              aria-current={d === today ? 'date' : undefined}
              aria-label={`${fmtDayLong(d)}, ${list.length ? t('{0} buổi học', list.length) : st === 'missing' ? t('chưa ghi buổi học') : st === 'planned' ? t('lịch dạy') : t('không có buổi học')}`}
              onClick={() => onPick(d)}
              className={cx('flex h-12 flex-col items-center gap-1 rounded-lg pt-1', at === d && 'bg-primary-soft inset-ring-2 inset-ring-primary', st === 'missing' && at !== d && 'bg-warn-soft')}
            >
              <span className={cx('inline-flex size-6 items-center justify-center rounded-full text-sm tnum', d === today ? 'bg-primary font-bold text-on-primary' : st === 'missing' ? 'font-bold text-warn' : list.length || st ? 'font-semibold' : 'text-muted')}>{Number(d.slice(8))}</span>
              <span className="flex h-2 items-center gap-0.5">
                {list.slice(0, 4).map((s) => (
                  <span key={s.id} className="size-2 rounded-full" style={s.status === 'cancelled' ? { boxShadow: 'inset 0 0 0 1.5px var(--control)' } : { background: colorOf(s.studentId) }} />
                ))}
                {st === 'missing' && <WarningCircle size={14} weight="fill" className="text-warn" aria-hidden />}
                {st === 'planned' && <span className="h-1 w-4 rounded-full bg-control" />}
              </span>
            </button>
          );
        })}
      </div>
      {plan && (
        <ul className="flex flex-wrap justify-center gap-x-4 pt-1.5 text-xs text-muted">
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" aria-hidden />{t(' Buổi học')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-full bg-control" aria-hidden />{t(' Lịch dạy')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <WarningCircle size={14} weight="fill" className="text-warn" aria-hidden />{t(' Chưa ghi')}
          </li>
        </ul>
      )}
    </Card>
  );
}

/** Một buổi trên lịch: vạch màu của học sinh, tên đậm, giờ nhạt. Nền chỉ tô ở buổi đang xem. */
function Entry({ s, name, sub, two, wide, on, color }: { s: Session; name: string; sub: string; two: boolean; wide: boolean; on: boolean; color: string }) {
  const off = s.status === 'cancelled';
  return (
    <span data-id={s.id} title={[s.startTime, s.studentName, s.topic, off && t('đã huỷ')].filter(Boolean).join(', ')} className={cx('block min-w-0 border-l-4 pl-1.5 leading-[18px]', two ? 'py-0.5' : 'py-px', on && 'rounded-r-md bg-surface')} style={{ borderLeftColor: off ? 'var(--control)' : color }}>
      <span className="flex min-w-0 items-baseline justify-between gap-1">
        <span className={cx('truncate', off ? 'text-muted line-through' : 'font-semibold')}>{name}</span>
        {wide && s.startTime && <span className="shrink-0 pr-1 text-xs text-muted tnum">{off ? t('huỷ') : s.startTime}</span>}
      </span>
      {two && sub && <span className="block truncate text-xs text-muted">{sub}</span>}
    </span>
  );
}

/** Ngày không có buổi nào: nói rõ vì sao trống và làm gì tiếp */
function EmptyDay({ date, state, today, plan, hidden }: { date: string; state: 'missing' | 'planned' | null; today: string; plan: SessionPlan; hidden: boolean }) {
  const time = teachingOn(plan.days, date)?.time;
  const text = hidden ? t('Buổi học ngày này đang bị bộ lọc ẩn') : state === 'missing' ? t('Ngày dạy này chưa ghi buổi học') : state === 'planned' ? t('Lịch dạy cố định{0}', time ? `, ${time}` : '') : t('Không có buổi học');
  return (
    <Card className="flex min-h-0 flex-col gap-3">
      <h2 className="font-semibold">{fmtDayLong(date)}</h2>
      <p className={cx('text-sm', state === 'missing' ? 'font-medium text-warn' : 'text-muted')}>{text}</p>
      <div className="flex flex-wrap gap-2">
        {date <= today && (
          <Button small onClick={() => plan.onAdd(date)}>
            <Plus size={18} aria-hidden />{t(' Ghi buổi học')}
          </Button>
        )}
        {state && (
          <Button small variant="secondary" onClick={() => plan.onAdd(date, true)}>
            <XCircle size={18} aria-hidden />{t(' Báo huỷ buổi')}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Part({ label, children }: { label: string; children: string }) {
  if (!children) return null;
  return (
    <div className="text-sm leading-relaxed">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="whitespace-pre-wrap">{children}</p>
    </div>
  );
}
