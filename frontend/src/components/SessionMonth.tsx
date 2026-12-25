// Buổi học theo tháng: lịch cả tháng bên trái, chi tiết buổi đang chọn bên phải. Điện thoại dùng danh sách thẻ.
import { useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@toan12/shared';
import { vnDate } from '@toan12/shared';
import { firstName, fmtDayLong } from '../lib/format';
import { useNoScroll } from '../lib/hooks';
import { CalendarBlank, CalendarCheck, Clock, Star, UsersThree, XCircle } from './icons';
import { SessionCard, Stars } from './lists';
import { FILL_SCROLL, Fit } from './layout';
import { Card, Chip, EmptyState, Stat, cx } from './ui';

const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/** Các tuần của tháng, bắt đầu từ Thứ hai; ô ngoài tháng là null */
function weeksOf(month: string): (string | null)[][] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export function SessionMonth({ month, sessions, showStudent, actions, footer, empty, stats }: { stats?: ReactNode; month: string; sessions: Session[]; showStudent?: boolean; actions?: (s: Session) => ReactNode; footer?: (s: Session) => ReactNode; empty?: ReactNode }) {
  const fit = useNoScroll();
  const [picked, setPicked] = useState<string | null>(null);
  const today = vnDate();
  const sorted = useMemo(() => [...sessions].sort((a, b) => (a.date + (a.startTime ?? '')).localeCompare(b.date + (b.startTime ?? ''))), [sessions]);
  const latest = [...sorted].reverse().find((s) => s.date <= today) ?? sorted[0];
  const cur = sorted.find((s) => s.id === picked) ?? latest;
  const done = sorted.filter((s) => s.status === 'done');
  const rated = done.filter((s) => s.rating);
  const hours = done.reduce((n, s) => n + s.durationMin, 0) / 60;
  const mood = rated.length ? rated.reduce((n, s) => n + s.rating!, 0) / rated.length : null;
  const vi = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const sameDay = cur ? sorted.filter((s) => s.date === cur.date) : [];

  return (
    <>
      {stats ?? <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={CalendarCheck} label="Buổi đã học" value={done.length} />
        <Stat icon={Clock} label="Tổng thời gian" value={vi(hours)} unit=" giờ" />
        <Stat icon={Star} label="Tinh thần trung bình" value={mood === null ? 'Chưa có' : vi(mood)} unit={mood === null ? undefined : '/5'} />
        {showStudent ? <Stat icon={UsersThree} label="Học sinh đã học" value={new Set(done.map((s) => s.studentId)).size} /> : <Stat icon={XCircle} label="Buổi đã huỷ" value={sorted.length - done.length} />}
      </div>}
      {!fit ? (
        sorted.length === 0 ? (
          (empty ?? <EmptyState icon={<CalendarBlank size={34} aria-hidden />} title="Tháng này chưa có buổi học" hint="Chọn tháng khác để xem." />)
        ) : (
          <Fit items={[...sorted].reverse()} row={0} mobile={6} resetKey={month} unit="buổi">
            {(slice) => (
              <div className="grid gap-2.5">
                {slice.map((s) => (
                  <SessionCard key={s.id} s={s} showStudent={showStudent} actions={actions?.(s)} footer={footer?.(s)} />
                ))}
              </div>
            )}
          </Fit>
        )
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] gap-3">
          <Card className="flex min-h-0 flex-col !p-2.5">
            <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-muted" aria-hidden>
              {DAYS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid min-h-0 flex-1 auto-rows-fr gap-1">
              {weeksOf(month).map((w, i) => (
                <div key={i} className="grid min-h-0 grid-cols-7 gap-1">
                  {w.map((d, j) => {
                    if (!d) return <span key={j} />;
                    const list = sorted.filter((s) => s.date === d);
                    const on = cur?.date === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={!list.length}
                        aria-pressed={on}
                        aria-label={`${fmtDayLong(d)}, ${list.length} buổi học`}
                        onClick={() => setPicked(list[0]!.id)}
                        className={cx('flex min-h-0 min-w-0 flex-col items-stretch gap-0.5 overflow-hidden rounded-lg border p-1 text-left text-xs', on ? 'border-primary bg-primary-soft' : list.length ? 'border-line hover:border-primary' : 'border-transparent bg-bg text-muted')}
                      >
                        <span className={cx('shrink-0 font-semibold tnum', d === today && 'text-primary underline underline-offset-2')}>{Number(d.slice(8))}</span>
                        {list.slice(0, list.length > 2 ? 1 : 2).map((s) => (
                          <span key={s.id} className={cx('flex shrink-0 items-center gap-1 truncate rounded px-1 leading-[18px]', s.status === 'cancelled' ? 'bg-bad-soft text-bad line-through' : 'bg-primary text-on-primary')}>
                            {showStudent && s.startTime && <span className="tnum">{s.startTime}</span>}
                            <span className="truncate">{showStudent ? firstName(s.studentName) : s.topic}</span>
                          </span>
                        ))}
                        {list.length > 2 && <span className="shrink-0 px-1 font-semibold text-primary">và {list.length - 1} buổi</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </Card>
          {cur ? (
            <Card className="flex min-h-0 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold first-letter:uppercase">{fmtDayLong(cur.date)}</h2>
                <div className="flex shrink-0">{actions?.(cur)}</div>
              </div>
              {sameDay.length > 1 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Các buổi trong ngày">
                  {sameDay.map((s) => (
                    <button key={s.id} type="button" aria-pressed={s.id === cur.id} onClick={() => setPicked(s.id)} className={cx('min-h-8 rounded-lg border px-2.5 text-[13px] font-medium', s.id === cur.id ? 'border-primary bg-primary-soft text-primary' : 'border-control hover:bg-primary-soft')}>
                      {s.startTime} {s.studentName}
                    </button>
                  ))}
                </div>
              )}
              <div className={cx(FILL_SCROLL, 'grid content-start gap-2.5')}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  {showStudent && <span className="font-semibold">{cur.studentName}</span>}
                  <span className="inline-flex items-center gap-1 text-muted">
                    <Clock size={16} aria-hidden /> {cur.startTime ? `${cur.startTime}, ` : ''}
                    {cur.durationMin} phút
                  </span>
                  <Stars value={cur.rating} />
                  {cur.status === 'cancelled' && <Chip tone="bad">Đã huỷ</Chip>}
                </div>
                <Part label="Chủ đề">{cur.topic}</Part>
                <Part label="Nội dung đã dạy">{cur.content}</Part>
                <Part label="Nhận xét">{cur.tutorNote}</Part>
                {footer?.(cur)}
              </div>
            </Card>
          ) : (
            <div>{empty ?? <EmptyState icon={<CalendarBlank size={34} aria-hidden />} title="Tháng này chưa có buổi học" hint="Chọn tháng khác để xem." />}</div>
          )}
        </div>
      )}
    </>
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
