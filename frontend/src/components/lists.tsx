// Danh sách dùng chung giữa các vai trò: bài về nhà của một học sinh, nhật ký buổi học.
import { useQuery } from '@tanstack/react-query';
import { Printer, Star } from '@phosphor-icons/react';
import type { Assignment, Session } from '@toan12/shared';
import { api } from '../lib/api';
import { dueText, fmtDateTime, fmtScore, fmtYmd } from '../lib/format';
import { StatusChip } from './badges';
import { Async, Card, Chip, EmptyState, LinkButton, ListSkeleton, cx } from './ui';

export function Stars({ value }: { value: number | null }) {
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Tinh thần ${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={16} weight={i <= value ? 'fill' : 'regular'} className={i <= value ? 'text-reward' : 'text-line'} aria-hidden />
      ))}
    </span>
  );
}

/** Đường dẫn xem bài làm theo vai trò */
export function AssignmentRow({ a, viewTo, printTo, showStudent }: { a: Assignment; viewTo?: string | null; printTo?: string; showStudent?: boolean }) {
  return (
    <Card raised={false} className="flex flex-wrap items-center justify-between gap-3 !p-3.5">
      <div className="min-w-0">
        <p className="truncate font-semibold">{a.examTitle}</p>
        <p className="text-sm text-muted">
          {showStudent && <>{a.studentName}, </>}
          {a.kind === 'homework' ? 'Bài về nhà' : 'Trên lớp'}, {a.status === 'submitted' || a.status === 'late' ? 'nộp ' + fmtDateTime(a.submittedAt) : dueText(a.dueAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {a.score10 !== null && <span className="text-lg font-bold tnum">{fmtScore(a.score10)}</span>}
        <StatusChip status={a.status} />
        {printTo && (
          <LinkButton to={printTo} small aria-label={`In đề ${a.examTitle}`}>
            <Printer size={18} aria-hidden /> In đề
          </LinkButton>
        )}
        {viewTo && (
          <LinkButton to={viewTo} small aria-label={`Xem bài ${a.examTitle}`}>
            Xem bài
          </LinkButton>
        )}
      </div>
    </Card>
  );
}

export function StudentAssignments({ studentId, resultPath, printPath }: { studentId: string; resultPath: (attemptId: string) => string; printPath?: (assignmentId: string) => string }) {
  const q = useQuery({ queryKey: ['assignments', { studentId }], queryFn: () => api.assignments.list({ studentId }) });
  return (
    <Async q={q} skeleton={<ListSkeleton rows={3} className="h-16" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title="Chưa có bài nào" hint="Bài được giao sẽ hiện ở đây cùng trạng thái và điểm." />}>
      {(d) => (
        <div className="grid gap-2.5">
          {d.assignments.map((a) => (
            <AssignmentRow key={a.id} a={a} printTo={printPath?.(a.id)} viewTo={a.attemptId && (a.status === 'submitted' || a.status === 'late') ? resultPath(a.attemptId) : null} />
          ))}
        </div>
      )}
    </Async>
  );
}

export function SessionCard({ s, showStudent, actions, footer }: { s: Session; showStudent?: boolean; actions?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Card raised={false} className={cx('grid gap-1.5 !p-3.5', s.status === 'cancelled' && 'opacity-70')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {fmtYmd(s.date)}
          {s.startTime ? `, ${s.startTime}` : ''}
          {showStudent && <span className="font-normal text-muted">, {s.studentName}</span>}
        </p>
        <div className="flex items-center gap-2">
          {s.status === 'cancelled' && <Chip tone="bad">Đã huỷ</Chip>}
          <Stars value={s.rating} />
          {actions}
        </div>
      </div>
      {s.topic && <p className="font-medium text-primary">{s.topic}</p>}
      {s.content && <p className="leading-relaxed">{s.content}</p>}
      {s.tutorNote && <p className="leading-relaxed text-muted">Nhận xét: {s.tutorNote}</p>}
      <p className="text-sm text-muted">{s.durationMin} phút</p>
      {footer}
    </Card>
  );
}

export function StudentSessions({ studentId, month }: { studentId: string; month?: string }) {
  const q = useQuery({ queryKey: ['sessions', { studentId, month: month ?? null }], queryFn: () => api.sessions.list({ studentId, month }) });
  return (
    <Async q={q} skeleton={<ListSkeleton rows={3} className="h-24" />} isEmpty={(d) => d.sessions.length === 0} empty={<EmptyState title="Chưa có buổi học nào" hint="Nhật ký buổi học sẽ hiện ở đây sau khi gia sư ghi lại." />}>
      {(d) => (
        <div className="grid gap-2.5">
          {d.sessions.map((s) => (
            <SessionCard key={s.id} s={s} />
          ))}
        </div>
      )}
    </Async>
  );
}
