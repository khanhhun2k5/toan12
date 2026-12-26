// Trang phụ huynh: danh sách con, chi tiết từng con (tổng quan, bài về nhà, buổi học, học phí).
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CaretRight, ChartLineUp, CheckCircle, ClipboardText, Fire, GraduationCap, Hourglass, ListChecks, Medal, UsersThree, Wallet } from '../../components/icons';
import { formatVnd, monthLabel, t, tMany } from '@toan12/shared';
import { api } from '../../lib/api';
import { Page, PanelField } from '../../components/layout';
import { SessionMonth } from '../../components/SessionMonth';
import { PhoneMonthFilter, StudentSessions, useMonthParam } from '../../components/StudentSessions';
import { Async, Card, EmptyState, IconTile, ListSkeleton, ScoreRing, Select, Skeleton, Stat, Tabs } from '../../components/ui';
import { LearningDashboard } from '../../features/learning/LearningDashboard';
import { StudentPanel, usePanelState } from '../../features/learning/StudentPanel';
import { RewardsBoard } from '../../components/StudentInsights';
import { StudentAssignments } from '../../components/lists';

export function Children() {
  const q = useQuery({ queryKey: ['parent-children'], queryFn: api.parentChildren });
  // Chỉ có 1 con thì vào thẳng trang của con
  if (q.data?.children.length === 1) return <Navigate to={`/p/child/${q.data.children[0]!.id}`} replace />;
  return (
    <Page icon={UsersThree} title={t('Con của tôi')}>
      <Async
        q={q}
        skeleton={<div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>}
        isEmpty={(d) => d.children.length === 0}
        empty={<EmptyState title={t('Chưa có học sinh nào được liên kết')} hint={t('Hãy nhờ gia sư liên kết tài khoản của bạn với con.')} />}
      >
        {(d) => (
          <div className="grid gap-4 md:grid-cols-2">
            {d.children.map((c) => (
              <Link key={c.id} to={`/p/child/${c.id}`} className="group block rounded-2xl">
                <Card className="grid gap-3 transition group-hover:border-primary">
                  <div className="flex items-center gap-3">
                    <IconTile icon={GraduationCap} large />
                    <h2 className="flex-1 text-base font-semibold">{c.displayName}</h2>
                    <CaretRight size={20} className="text-muted" aria-hidden />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-muted">{t('Điểm gần nhất')}</dt>
                      <dd className="text-xl font-bold tnum">{c.lastScore10 === null ? t('Chưa có') : <ScoreRing score={c.lastScore10} />}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t('Bài chưa làm')}</dt>
                      <dd className="flex items-center gap-1 text-xl font-bold tnum">
                        <ListChecks size={20} className="text-primary" aria-hidden /> {c.pendingHomework}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t('Chuỗi đúng hạn')}</dt>
                      <dd className="flex items-center gap-1 text-xl font-bold tnum">
                        <Fire size={20} weight="fill" className="text-reward" aria-hidden /> {c.progress.streak}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t('Cấp')}</dt>
                      <dd className="flex items-center gap-1 text-xl font-bold tnum">
                        <Medal size={20} className="text-primary" aria-hidden /> {c.progress.level}</dd>
                    </div>
                  </dl>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Async>
    </Page>
  );
}

const TABS = [
  { value: 'overview', label: t('Kết quả'), icon: ChartLineUp },
  { value: 'homework', label: t('Bài tập'), icon: ClipboardText },
  { value: 'sessions', label: tMany('Buổi học'), icon: CalendarCheck },
  { value: 'rewards', label: t('Khích lệ'), icon: Medal },
  { value: 'fees', label: t('Học phí'), icon: Wallet },
] as const;
type Tab = (typeof TABS)[number]['value'];

export function ChildDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // Tab nằm trên địa chỉ để bấm Quay lại (từ trang in, trang kết quả) về đúng chỗ
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'overview';
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });
  const kids = useQuery({ queryKey: ['parent-children'], queryFn: api.parentChildren });
  const child = kids.data?.children.find((c) => c.id === id);
  const many = (kids.data?.children.length ?? 0) > 1;
  const state = usePanelState(tab);
  return (
    <Page
      icon={GraduationCap}
      title={child?.displayName ?? t('Con của tôi')}
      back={many ? { to: '/p', label: t('Tất cả các con') } : undefined}
      tabs={<Tabs value={tab} onChange={setTab} label={t('Thông tin của con')} tabs={TABS} />}
      // Mục khích lệ không có gì để lọc: chỉ còn dải trái khi có nhiều con để đổi qua lại
      panel={
        tab === 'rewards' && !many
          ? null
          : {
              ...state,
              children: (
                <>
                  {many && (
                    <PanelField label={t('Con')}>
                      <Select value={id} onChange={(e) => navigate(`/p/child/${e.target.value}${tab === 'overview' ? '' : `?tab=${tab}`}`)}>
                        {kids.data!.children.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.displayName}
                          </option>
                        ))}
                      </Select>
                    </PanelField>
                  )}
                  <StudentPanel tab={tab} studentId={id} />
                  {tab === 'homework' && <p className="text-xs leading-relaxed text-muted">{t('Phụ huynh có thể in đề cho con làm trên giấy. Đáp án và lời giải in được sau khi con nộp bài.')}</p>}
                </>
              ),
            }
      }
    >
      {tab === 'overview' && <LearningDashboard key={id} studentId={id} viewer="parent" resultPath={(a) => `/p/result/${a}`} />}
      {tab === 'homework' && <StudentAssignments studentId={id} resultPath={(a) => `/p/result/${a}`} printPath={(a) => `/p/print/${a}`} />}
      {tab === 'sessions' && <StudentSessions studentId={id} />}
      {tab === 'rewards' && <RewardsBoard studentId={id} />}
      {tab === 'fees' && <Fees studentId={id} />}
    </Page>
  );
}

/** Học phí một tháng: số tiền, số buổi, trạng thái và lịch các buổi được tính tiền. */
function Fees({ studentId }: { studentId: string }) {
  const [month] = useMonthParam();
  const q = useQuery({ queryKey: ['salary-student', studentId, month], queryFn: () => api.salary.student(studentId, month) });
  const sessions = useQuery({ queryKey: ['sessions', { studentId, month }], queryFn: () => api.sessions.list({ studentId, month }) });
  return (
    <>
    <PhoneMonthFilter />
    <Async q={q} skeleton={<ListSkeleton rows={1} className="h-36" />}>
      {(s) => {
        const row = s.rows.find((r) => r.studentId === studentId);
        if (!row || row.sessions === 0) return <EmptyState title={t('Tháng này chưa có buổi học')} hint={t('Học phí sẽ hiện khi gia sư ghi buổi học.')} />;
        return (
          <SessionMonth
            month={month}
            sessions={sessions.data?.sessions ?? []}
            stats={
              <div className="grid shrink-0 grid-cols-2 gap-3 max-sm:[&>:first-child]:col-span-2 sm:grid-cols-3">
                <Stat icon={Wallet} label={t('Học phí {0}', monthLabel(s.month, true))} value={formatVnd(row.amount)} />
                <Stat icon={CalendarCheck} label={t('Số buổi tính tiền')} value={row.sessions} hint={t('{0} mỗi buổi', formatVnd(s.feePerSession))} />
                <Stat icon={row.paid ? CheckCircle : Hourglass} tone={row.paid ? 'good' : 'warn'} label={t('Trạng thái')} value={<span className="text-base">{row.paid ? t('Đã thanh toán') : t('Chưa thanh toán')}</span>} />
              </div>
            }
          />
        );
      }}
    </Async>
    </>
  );
}
