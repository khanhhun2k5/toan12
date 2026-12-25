// Trang đầu của gia sư, gọn trong một màn hình: số liệu tháng, học sinh cần chú ý, bài vừa nộp, bài sắp đến hạn, thu nhập.
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, studentAlerts, type Alert, type Assignment, type ClassRow, t, tMany } from '@toan12/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dueText, firstName, fmtDateTime, fmtPct, fmtScore, greeting } from '../../lib/format';
import { useClearParams, useNoScroll, useParamState, useSize } from '../../lib/hooks';
import { Async, Card, Chip, EmptyState, LinkButton, ScoreRing, SectionTitle, Select, Skeleton, Stat, cx } from '../../components/ui';
import { Fit, Page, PanelField, Slicer } from '../../components/layout';
import { PaymentGrid, PaymentLegend, oldDebt } from '../../components/charts/PaymentGrid';
import { CalendarCheck, CalendarPlus, CheckCircle, ClipboardText, Hourglass, House, Lightning, PencilSimpleLine, Receipt, Target, TrendDown, UsersThree, Wallet, Warning, WarningCircle, type Icon } from '../../components/icons';
import { Sparkline } from '../../components/charts/Sparkline';
import { topicIcon } from '../../features/learning/topicIcon';

const ALERT: Record<Alert, { icon: Icon; tone: 'bad' | 'warn'; text: (r: ClassRow) => string }> = {
  overdue: { icon: WarningCircle, tone: 'bad', text: (r) => t('{0} bài quá hạn', r.overdue) },
  falling: { icon: TrendDown, tone: 'bad', text: () => t('Điểm giảm') },
  low: { icon: Warning, tone: 'warn', text: () => t('Dưới 5 điểm') },
  idle: { icon: Hourglass, tone: 'warn', text: () => t('Hơn 14 ngày chưa nộp') },
};
const ORDER: Alert[] = ['overdue', 'falling', 'low', 'idle'];

type Signal = Alert | '' | 'any';
const SIGNALS: { value: Signal; label: string }[] = [
  { value: '', label: t('Tất cả') },
  { value: 'any', label: t('Cần chú ý') },
  { value: 'overdue', label: t('Có bài quá hạn') },
  { value: 'falling', label: t('Điểm giảm') },
  { value: 'low', label: t('Dưới 5 điểm') },
  { value: 'idle', label: t('Lâu chưa nộp') },
];
const matches = (alerts: Alert[], s: Signal) => (s === '' ? true : s === 'any' ? alerts.length > 0 : alerts.includes(s));
const ROW = 50;

export function Dashboard() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['overview'], queryFn: api.stats.overview });
  const open = useQuery({ queryKey: ['assignments', { studentId: '', kind: '' }], queryFn: () => api.assignments.list({ studentId: '', kind: '' }) });
  const [signal, setSignal] = useParamState('dau-hieu') as [Signal, (v: Signal) => void];
  const [student, setStudent] = useParamState('hs');
  const clear = useClearParams('dau-hieu', 'hs');
  const all = (q.data?.classRows ?? [])
    .map((r) => ({ r, alerts: studentAlerts(r) }))
    .sort((a, b) => rank(a.alerts) - rank(b.alerts) || a.r.studentName.localeCompare(b.r.studentName));
  const rows = all.filter((x) => matches(x.alerts, signal) && (!student || x.r.studentId === student));
  const mine = (id: string) => !student || id === student;
  const waiting = (open.data?.assignments ?? [])
    .filter((a) => mine(a.studentId) && a.dueAt && (a.status === 'pending' || a.status === 'in_progress'))
    .sort((a, b) => Date.parse(a.dueAt!) - Date.parse(b.dueAt!));
  return (
    <Page
      title={`${greeting()}, ${user?.displayName ?? ''}`}
      icon={House}
      actions={
        <>
          <LinkButton small to="/t/sessions?new=1">
            <CalendarPlus size={18} aria-hidden />{t(' Ghi buổi học')}
          </LinkButton>
          <LinkButton small to="/t/questions/new">
            <PencilSimpleLine size={18} aria-hidden />{t(' Soạn câu hỏi')}
          </LinkButton>
          <LinkButton small variant="primary" to="/t/quick">
            <Lightning size={18} aria-hidden />{t(' Ra đề nhanh')}
          </LinkButton>
        </>
      }
      panel={{
        active: Number(!!signal) + Number(!!student),
        onClear: clear,
        children: (
          <>
            <Slicer label={t('Dấu hiệu')} value={signal} onChange={setSignal} options={SIGNALS.map((s) => ({ ...s, count: q.data ? all.filter((x) => matches(x.alerts, s.value)).length : undefined }))} />
            <PanelField label={t('Học sinh')}>
              <Select value={student} onChange={(e) => setStudent(e.target.value)}>
                <option value="">{t('Tất cả học sinh')}</option>
                {all.map(({ r }) => (
                  <option key={r.studentId} value={r.studentId}>
                    {r.studentName}
                  </option>
                ))}
              </Select>
            </PanelField>
          </>
        ),
      }}
    >
      <Async
        q={q}
        skeleton={
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label={t('Đang tải')}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        }
      >
        {(o) => (
          <>
            <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat icon={UsersThree} label={tMany('Học sinh')} value={o.studentCount} hint={t('{0} phụ huynh', o.parentCount)} />
              <Stat icon={ClipboardText} label={t('Bài về nhà chờ làm')} value={o.pendingHomework} hint={o.overdueHomework ? t('{0} bài quá hạn', o.overdueHomework) : t('Không có bài quá hạn')} />
              <Stat icon={CalendarCheck} label={t('Buổi học tháng này')} value={o.sessionsThisMonth} hint={t('Cả tháng trước: {0} buổi', o.sessionsLastMonth)} />
              <Stat icon={Wallet} label={t('Thu nhập tháng này')} value={<span className="text-lg sm:text-[22px]">{formatVnd(o.incomeThisMonth)}</span>} hint={t('Cả tháng trước: {0}', formatVnd(o.incomeLastMonth))} />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1fr)_320px]">
              <StudentsAndIncome rows={rows} total={all.length} />
              <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
                <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
                  <SectionTitle icon={CheckCircle}>{t('Bài vừa nộp')}</SectionTitle>
                  <Rows
                    empty={t('Chưa có bài nào được nộp.')}
                    list={o.recentSubmissions.filter((a) => mine(a.studentId))}
                    to={(a) => `/t/result/${a.attemptId}`}
                    lead={(a) => <ScoreRing score={a.score10 ?? 0} size={36} />}
                    sub={(a) => fmtDateTime(a.submittedAt)}
                  />
                </Card>
                <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
                  <SectionTitle icon={Hourglass}>{t('Bài sắp đến hạn')}</SectionTitle>
                  <Rows empty={t('Không có bài nào đang chờ.')} list={waiting} to={(a) => `/t/homework?hs=${a.studentId}`} lead={() => <Hourglass size={20} className="mx-2 shrink-0 text-warn" aria-hidden />} sub={(a) => dueText(a.dueAt)} />
                </Card>
              </div>
            </div>
          </>
        )}
      </Async>
    </Page>
  );
}

function Rows({ list, empty, to, lead, sub }: { list: Assignment[]; empty: string; to: (a: Assignment) => string; lead: (a: Assignment) => React.ReactNode; sub: (a: Assignment) => string }) {
  if (!list.length) return <p className="py-3 text-center text-sm text-muted">{empty}</p>;
  return (
    <Fit items={list} row={44} mobile={4} unit={t('bài')}>
      {(slice) => (
        <ul>
          {slice.map((a) => (
            <li key={a.id}>
              <Link to={to(a)} title={`${a.studentName}: ${a.examTitle}`} className="flex h-11 items-center gap-2.5 rounded-lg px-1 transition hover:bg-primary-soft">
                {lead(a)}
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-sm">
                    <b className="font-semibold">{firstName(a.studentName)}</b>, {a.examTitle}
                  </span>
                  <span className="block truncate text-xs text-muted">{sub(a)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Fit>
  );
}

/** Bảng học sinh chiếm đúng phần nó cần; còn chỗ thì hiện thêm biểu đồ thu nhập. */
function StudentsAndIncome({ rows, total }: { rows: { r: ClassRow; alerts: Alert[] }[]; total: number }) {
  const { ref, height } = useSize<HTMLDivElement>();
  const need = 28 + 34 + 26 + Math.max(1, rows.length) * ROW;
  const fit = useNoScroll();
  // Điện thoại không giới hạn chiều cao: luôn đủ chỗ, thẻ cao theo nội dung
  const room = !fit || height - need - 12 >= 130;
  const navigate = useNavigate();
  const hist = useQuery({ queryKey: ['salary-history'], queryFn: () => api.salary.history(12) });
  return (
    <div ref={ref} className="flex min-w-0 flex-col gap-3 fit:min-h-0">
      <Card className={cx('flex min-w-0 flex-col', room ? 'shrink-0' : 'fit:min-h-0 fit:flex-1')}>
        <SectionTitle icon={Target} info={t('Xếp theo mức gấp: bài quá hạn, điểm giảm (3 bài gần nhất thấp hơn 3 bài trước từ 1 điểm), trung bình 3 bài dưới 5, hơn 14 ngày chưa nộp bài. Điểm lấy trong 90 ngày.')}>
          {t('Tình hình học sinh')}
        </SectionTitle>
        {rows.length === 0 ? (
          total ? (
            <p className="py-3 text-center text-sm text-muted">{t('Không có học sinh nào khớp bộ lọc.')}</p>
          ) : (
            <EmptyState icon={<UsersThree size={34} aria-hidden />} title={t('Chưa có học sinh')} hint={t('Tạo tài khoản học sinh để bắt đầu.')} action={<LinkButton to="/t/students" variant="primary">{t('Thêm học sinh')}</LinkButton>} />
          )
        ) : (
          <div className={cx('flex min-w-0 flex-col', !room && 'fit:min-h-0 fit:flex-1')} style={fit && room ? { height: 26 + rows.length * ROW } : undefined}>
            <Fit items={rows} row={ROW} head={26} unit={t('học sinh')}>
              {(slice) => (
                <>
                  <div className={cx(GRID, 'hidden h-[26px] text-xs font-medium text-muted fit:grid')} aria-hidden>
                    <span>{t('Họ tên')}</span>
                    <span>{t('Dấu hiệu')}</span>
                    <span>{t('3 bài gần nhất')}</span>
                    <span>{t('Chủ đề yếu nhất')}</span>
                    <span />
                  </div>
                  <ul>
                    {slice.map(({ r, alerts }) => (
                      <StudentRow key={r.studentId} r={r} alerts={alerts} />
                    ))}
                  </ul>
                </>
              )}
            </Fit>
          </div>
        )}
      </Card>
      {(room || height === 0) && (
        <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
          <SectionTitle icon={Receipt} action={hist.data && <PaymentLegend debt={oldDebt(hist.data.students)} />}>
            {t('Thu học phí')}
          </SectionTitle>
          <Async q={hist} skeleton={<Skeleton className="h-32" />}>
            {(h) => (
              <PaymentGrid compact data={h} rows={h.students} onMonth={(m) => navigate(`/t/salary?thang=${m}`)} />
            )}
          </Async>
        </Card>
      )}
    </div>
  );
}

const GRID = 'items-center gap-x-3 grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_126px_minmax(0,1fr)_auto]';
const rank = (a: Alert[]) => (a.length ? ORDER.indexOf(a[0]!) * 10 - a.length : 100);

function StudentRow({ r, alerts }: { r: ClassRow; alerts: Alert[] }) {
  const last = r.scores.slice(-3);
  const avg = last.length ? last.reduce((s, x) => s + x, 0) / last.length : null;
  const TopicI = topicIcon(r.weakTopic?.topic ?? '');
  const review = r.weakTopic && r.weakTopic.ratio < 0.8 ? r.weakTopic : null;
  return (
    <li className={cx('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-line py-2 fit:h-[50px] fit:py-0', 'fit:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_126px_minmax(0,1fr)_auto]')}>
      <Link to={`/t/students/${r.studentId}`} title={r.studentName} className="truncate font-semibold hover:text-primary hover:underline phone:-my-2.5 phone:py-2.5">
        {r.studentName}
      </Link>
      <div className="order-3 col-span-2 flex flex-wrap gap-1 fit:order-none fit:col-span-1 fit:gap-0.5">
        {alerts.length === 0 ? (
          <Chip tone={r.scores.length >= 3 ? 'good' : 'muted'}>
            {r.scores.length >= 3 ? <CheckCircle size={14} aria-hidden /> : <Hourglass size={14} aria-hidden />} {r.scores.length >= 3 ? t('Ổn định') : t('Chưa đủ 3 bài')}
          </Chip>
        ) : (
          alerts.map((k) => {
            const A = ALERT[k];
            return (
              <Chip key={k} tone={A.tone} className="!px-2">
                <A.icon size={14} aria-hidden /> {A.text(r)}
              </Chip>
            );
          })
        )}
      </div>
      <div className="flex items-center gap-2 justify-self-end fit:justify-self-start">
        {avg !== null && <span className="w-8 text-lg font-bold tnum">{fmtScore(avg, 1)}</span>}
        <Sparkline values={r.scores} width={84} height={28} label={t('Điểm {0} bài gần nhất của {1}', r.scores.length, r.studentName)} />
      </div>
      <p className="order-4 flex min-w-0 items-center gap-1.5 text-sm fit:order-none">
        {review && (
          <>
            <TopicI size={18} className="shrink-0 text-focus" aria-hidden />
            <span className="truncate" title={t(review.topic)}>
              {t(review.topic)}
            </span>
            <span className="shrink-0 text-xs text-muted">{fmtPct(review.ratio)}</span>
          </>
        )}
      </p>
      <LinkButton small className="order-5 justify-self-end fit:order-none fit:!min-h-8 fit:!px-2.5" to={`/t/quick?student=${r.studentId}${review ? `&topic=${encodeURIComponent(review.topic)}` : ''}`} aria-label={t('Ra đề cho {0}', r.studentName)}>
        <Lightning size={16} aria-hidden />{t(' Ra đề')}
      </LinkButton>
    </li>
  );
}
