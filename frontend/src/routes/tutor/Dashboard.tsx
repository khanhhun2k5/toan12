import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, Lightning, PencilSimpleLine } from '@phosphor-icons/react';
import { formatVnd } from '@toan12/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { fmtDateTime, fmtScore, greeting } from '../../lib/format';
import { Async, Card, EmptyState, LinkButton, PageHeader, Skeleton, Stat } from '../../components/ui';

export function Dashboard() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['overview'], queryFn: api.stats.overview });
  return (
    <div className="grid gap-5">
      <PageHeader title={`${greeting()}, ${user?.displayName ?? ''}`} subtitle="Tổng quan hôm nay của lớp học." />
      <div className="flex flex-wrap gap-2">
        <LinkButton to="/t/quick" variant="primary">
          <Lightning size={20} weight="fill" aria-hidden /> Ra đề nhanh
        </LinkButton>
        <LinkButton to="/t/questions/new">
          <PencilSimpleLine size={20} aria-hidden /> Soạn câu hỏi
        </LinkButton>
        <LinkButton to="/t/sessions?new=1">
          <CalendarPlus size={20} aria-hidden /> Ghi buổi học
        </LinkButton>
      </div>
      <Async
        q={q}
        skeleton={
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        }
      >
        {(o) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Học sinh" value={o.studentCount} hint={`${o.parentCount} phụ huynh`} />
              <Stat label="Bài về nhà chờ làm" value={o.pendingHomework} hint={o.overdueHomework ? `${o.overdueHomework} bài quá hạn` : 'Không có bài quá hạn'} tone={o.overdueHomework ? 'bad' : undefined} />
              <Stat label="Buổi học tháng này" value={o.sessionsThisMonth} />
              <Stat label="Thu nhập tháng này" value={formatVnd(o.incomeThisMonth)} tone="good" />
            </div>
            <section aria-labelledby="recent">
              <h2 id="recent" className="mb-3 text-lg font-semibold">
                Bài vừa nộp
              </h2>
              {o.recentSubmissions.length === 0 ? (
                <EmptyState title="Chưa có bài nào được nộp" hint="Giao một đề cho học sinh để bắt đầu." action={<LinkButton to="/t/quick" variant="primary">Ra đề nhanh</LinkButton>} />
              ) : (
                <div className="grid gap-2.5">
                  {o.recentSubmissions.map((a) => (
                    <Card key={a.id} raised={false} className="flex flex-wrap items-center justify-between gap-3 !p-3.5">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {a.studentName}, {a.examTitle}
                        </p>
                        <p className="text-sm text-muted">Nộp lúc {fmtDateTime(a.submittedAt)}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xl font-bold tnum">{fmtScore(a.score10)}</span>
                        {a.attemptId && (
                          <Link to={`/t/result/${a.attemptId}`} className="font-semibold text-primary hover:underline">
                            Xem bài
                          </Link>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </Async>
    </div>
  );
}
