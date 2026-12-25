// Trang chủ, danh sách bài tập, thống kê của học sinh.
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Clock, PlayCircle } from '@phosphor-icons/react';
import type { Assignment } from '@toan12/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dueText, firstName, greeting } from '../../lib/format';
import { Async, Card, Chip, EmptyState, LinkButton, ListSkeleton, PageHeader, cx } from '../../components/ui';
import { StatusChip } from '../../components/badges';
import { BadgesCard, Charts, PraisesCard, ProgressCard } from '../../components/StudentInsights';
import { AssignmentRow } from '../../components/lists';

const TODO = new Set(['pending', 'in_progress', 'overdue']);

function TodoCard({ a }: { a: Assignment }) {
  const ms = a.dueAt ? Date.parse(a.dueAt) - Date.now() : null;
  const soon = ms !== null && ms > 0 && ms < 24 * 3600 * 1000;
  return (
    <Card raised={false} className={cx('flex flex-wrap items-center justify-between gap-3 !p-3.5', soon && 'border-warn')}>
      <div className="min-w-0">
        <p className="truncate text-lg font-semibold">{a.examTitle}</p>
        <p className={cx('flex items-center gap-1.5 text-sm', soon ? 'font-semibold text-warn' : a.status === 'overdue' ? 'text-bad' : 'text-muted')}>
          <Clock size={16} aria-hidden /> {dueText(a.dueAt)}
        </p>
        {a.oralReview && <p className="mt-1 text-sm font-medium">Đầu buổi sau, em sẽ giải thích cách làm một câu trong bài.</p>}
        {a.note && <p className="mt-1 text-sm text-muted">Lời nhắn: {a.note}</p>}
      </div>
      <div className="flex items-center gap-3">
        {a.paused ? <Chip>Đang tạm dừng</Chip> : <StatusChip status={a.status} />}
        <LinkButton to={`/s/do/${a.id}`} variant="primary">
          <PlayCircle size={20} weight="fill" aria-hidden /> {a.status === 'in_progress' ? 'Làm tiếp' : 'Làm bài'}
        </LinkButton>
      </div>
    </Card>
  );
}

export function StudentHome() {
  const { user } = useAuth();
  const id = user!.id;
  const as = useQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() });
  return (
    <div className="grid gap-5">
      <PageHeader title={`${greeting()}, ${firstName(user!.displayName)}`} subtitle="Hôm nay mình làm gì nhỉ?" />
      <ProgressCard studentId={id} />
      <section aria-labelledby="todo">
        <h2 id="todo" className="mb-3 text-lg font-semibold">
          Bài cần làm
        </h2>
        <Async
          q={as}
          skeleton={<ListSkeleton rows={2} className="h-20" />}
          isEmpty={(d) => !d.assignments.some((a) => TODO.has(a.status))}
          empty={<EmptyState title="Em đã làm hết bài rồi" hint="Khi thầy/cô giao bài mới, bài sẽ hiện ở đây." />}
        >
          {(d) => (
            <div className="grid gap-2.5">
              {d.assignments
                .filter((a) => TODO.has(a.status))
                .sort((x, y) => (x.dueAt ? Date.parse(x.dueAt) : Infinity) - (y.dueAt ? Date.parse(y.dueAt) : Infinity))
                .map((a) => (
                  <TodoCard key={a.id} a={a} />
                ))}
            </div>
          )}
        </Async>
      </section>
      <PraisesCardLatest studentId={id} />
      <BadgesCard studentId={id} />
    </div>
  );
}

function PraisesCardLatest({ studentId }: { studentId: string }) {
  return <PraisesCard studentId={studentId} title="Lời khen mới nhất của thầy/cô" />;
}

export function Assignments() {
  const q = useQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() });
  return (
    <div>
      <PageHeader title="Bài tập" subtitle="Tất cả bài thầy/cô đã giao." />
      <Async q={q} skeleton={<ListSkeleton rows={4} className="h-16" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title="Chưa có bài nào" hint="Khi thầy/cô giao bài, bài sẽ hiện ở đây." />}>
        {(d) => (
          <div className="grid gap-2.5">
            {d.assignments.map((a) =>
              TODO.has(a.status) ? (
                <TodoCard key={a.id} a={a} />
              ) : (
                <AssignmentRow key={a.id} a={a} viewTo={a.attemptId ? `/s/result/${a.attemptId}` : null} />
              ),
            )}
          </div>
        )}
      </Async>
    </div>
  );
}

export function StudentStatsPage() {
  const { user } = useAuth();
  const id = user!.id;
  const q = useQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() });
  return (
    <div className="grid gap-5">
      <PageHeader title="Thống kê của em" subtitle="Điểm, dạng câu và chủ đề cần ôn." />
      <Charts studentId={id} />
      <section aria-labelledby="hist">
        <h2 id="hist" className="mb-3 text-lg font-semibold">
          Lịch sử bài
        </h2>
        <Async q={q} skeleton={<ListSkeleton rows={3} className="h-16" />} isEmpty={(d) => !d.assignments.some((a) => a.attemptId)} empty={<EmptyState title="Chưa có bài nào được nộp" hint="Nộp bài đầu tiên để bắt đầu lịch sử." />}>
          {(d) => (
            <div className="grid gap-2.5">
              {d.assignments
                .filter((a) => a.attemptId && (a.status === 'submitted' || a.status === 'late'))
                .map((a) => (
                  <AssignmentRow key={a.id} a={a} viewTo={`/s/result/${a.attemptId}`} />
                ))}
            </div>
          )}
        </Async>
      </section>
      <p className="text-sm text-muted">
        <Chip>Mẹo</Chip> Xem biểu đồ chủ đề để biết nên ôn phần nào trước. <Link to="/s/assignments" className="font-semibold text-primary hover:underline">Về danh sách bài tập</Link>
      </p>
    </div>
  );
}
