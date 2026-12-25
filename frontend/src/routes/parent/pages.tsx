// Trang phụ huynh: danh sách con, chi tiết từng con (tổng quan, bài về nhà, buổi học, học phí).
import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CaretLeft, CaretRight, Fire } from '@phosphor-icons/react';
import { formatVnd, monthLabel, vnMonth } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtScore } from '../../lib/format';
import { MonthPicker } from '../../components/MonthPicker';
import { Async, Card, Chip, EmptyState, ListSkeleton, PageHeader, Skeleton, Tabs } from '../../components/ui';
import { BadgesCard, Charts, PraisesCard, ProgressCard } from '../../components/StudentInsights';
import { StudentAssignments, StudentSessions } from '../../components/lists';

export function Children() {
  const q = useQuery({ queryKey: ['parent-children'], queryFn: api.parentChildren });
  // Chỉ có 1 con thì vào thẳng trang của con
  if (q.data?.children.length === 1) return <Navigate to={`/p/child/${q.data.children[0]!.id}`} replace />;
  return (
    <div>
      <PageHeader title="Con của tôi" subtitle="Theo dõi việc học của con." />
      <Async
        q={q}
        skeleton={<div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>}
        isEmpty={(d) => d.children.length === 0}
        empty={<EmptyState title="Chưa có học sinh nào được liên kết" hint="Hãy nhờ gia sư liên kết tài khoản của bạn với con." />}
      >
        {(d) => (
          <div className="grid gap-4 md:grid-cols-2">
            {d.children.map((c) => (
              <Link key={c.id} to={`/p/child/${c.id}`} className="group block rounded-2xl">
                <Card className="grid gap-3 transition group-hover:border-primary">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">{c.displayName}</h2>
                    <CaretRight size={20} className="text-muted" aria-hidden />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-muted">Điểm gần nhất</dt>
                      <dd className="text-xl font-bold tnum">{c.lastScore10 === null ? 'Chưa có' : fmtScore(c.lastScore10)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Bài chưa làm</dt>
                      <dd className="text-xl font-bold tnum">{c.pendingHomework}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Chuỗi đúng hạn</dt>
                      <dd className="flex items-center gap-1 text-xl font-bold tnum">
                        <Fire size={20} weight="fill" className="text-reward" aria-hidden /> {c.progress.streak}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Cấp</dt>
                      <dd className="text-xl font-bold tnum">{c.progress.level}</dd>
                    </div>
                  </dl>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}

const TABS = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'homework', label: 'Bài tập' },
  { value: 'sessions', label: 'Buổi học' },
  { value: 'fees', label: 'Học phí' },
] as const;
type Tab = (typeof TABS)[number]['value'];

export function ChildDetail() {
  const { id = '' } = useParams();
  // Tab nằm trên địa chỉ để bấm Quay lại (từ trang in, trang kết quả) về đúng chỗ
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'overview';
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });
  const kids = useQuery({ queryKey: ['parent-children'], queryFn: api.parentChildren });
  const child = kids.data?.children.find((c) => c.id === id);
  return (
    <div>
      {kids.data && kids.data.children.length > 1 && (
        <Link to="/p" className="mb-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          <CaretLeft size={16} aria-hidden /> Tất cả các con
        </Link>
      )}
      <PageHeader title={child?.displayName ?? 'Con của tôi'} subtitle={child?.school ?? undefined} />
      <Tabs
        value={tab}
        onChange={setTab}
        label="Thông tin của con"
        tabs={TABS}
      />
      {tab === 'overview' && (
        <div className="grid gap-4">
          <ProgressCard studentId={id} />
          <Charts studentId={id} />
          <div className="grid gap-4 lg:grid-cols-2">
            <BadgesCard studentId={id} />
            <PraisesCard studentId={id} />
          </div>
        </div>
      )}
      {tab === 'homework' && (
        <div className="grid gap-3">
          <p className="text-sm text-muted">Phụ huynh có thể in đề cho con làm trên giấy. Đáp án và lời giải in được sau khi con nộp bài.</p>
          <StudentAssignments studentId={id} resultPath={(a) => `/p/result/${a}`} printPath={(a) => `/p/print/${a}`} />
        </div>
      )}
      {tab === 'sessions' && <StudentSessions studentId={id} />}
      {tab === 'fees' && <Fees studentId={id} />}
    </div>
  );
}

function Fees({ studentId }: { studentId: string }) {
  const [month, setMonth] = useState(vnMonth());
  const q = useQuery({ queryKey: ['salary-student', studentId, month], queryFn: () => api.salary.student(studentId, month) });
  return (
    <div className="grid gap-4">
      <MonthPicker month={month} onChange={setMonth} />
      <Async q={q} skeleton={<ListSkeleton rows={1} className="h-36" />}>
        {(s) => {
          const row = s.rows.find((r) => r.studentId === studentId);
          if (!row || row.sessions === 0) return <EmptyState title="Tháng này chưa có buổi học" hint="Học phí sẽ hiện khi gia sư ghi buổi học." />;
          return (
            <Card className="grid gap-2">
              <p className="text-muted">{monthLabel(s.month)}</p>
              <p className="text-3xl font-bold tnum">{formatVnd(row.amount)}</p>
              <p className="text-muted">
                {row.sessions} buổi x {formatVnd(s.feePerSession)}
              </p>
              <div>{row.paid ? <Chip tone="good">Đã thanh toán</Chip> : <Chip tone="warn">Chưa thanh toán</Chip>}</div>
            </Card>
          );
        }}
      </Async>
    </div>
  );
}
