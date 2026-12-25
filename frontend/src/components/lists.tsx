// Danh sách dùng chung giữa các vai trò: bài về nhà của một học sinh, nhật ký buổi học.
import { useQuery } from '@tanstack/react-query';
import { Clock, Eye, House, ListChecks, Presentation, Printer, Star } from './icons';
import { STATUS_LABELS, type Assignment, type AssignmentStatus, type Session } from '@toan12/shared';
import { api } from '../lib/api';
import { dueText, fmtDateTime, fmtYmd } from '../lib/format';
import { useClearParams, useParamState } from '../lib/hooks';
import { StatusChip, StatusIcon } from './badges';
import { Fit, Slicer } from './layout';
import { Async, Card, Chip, EmptyState, LinkButton, IconTile, ListSkeleton, ScoreRing, cx } from './ui';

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
    <Card raised={false} className="flex flex-wrap items-center gap-3 !p-3 fit:h-15 fit:flex-nowrap fit:!py-0">
      {a.score10 !== null ? <ScoreRing score={a.score10} size={44} /> : <IconTile icon={a.kind === 'homework' ? House : Presentation} tone={a.status === 'overdue' ? 'bad' : 'primary'} />}
      <div className="min-w-0 flex-1 basis-40 fit:basis-0">
        <p className="truncate font-semibold" title={a.examTitle}>{a.examTitle}</p>
        <p className="text-sm text-muted fit:truncate fit:text-[13px]">
          {showStudent && <>{a.studentName}, </>}
          {a.kind === 'homework' ? 'Bài về nhà' : 'Trên lớp'}, {a.status === 'submitted' || a.status === 'late' ? 'nộp ' + fmtDateTime(a.submittedAt) : dueText(a.dueAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 fit:shrink-0 fit:flex-nowrap">
        <StatusChip status={a.status} />
        {printTo && (
          <LinkButton to={printTo} small aria-label={`In đề ${a.examTitle}`}>
            <Printer size={18} aria-hidden /> In đề
          </LinkButton>
        )}
        {viewTo && (
          <LinkButton to={viewTo} small aria-label={`Xem bài ${a.examTitle}`}>
            <Eye size={18} aria-hidden /> Xem bài
          </LinkButton>
        )}
      </div>
    </Card>
  );
}

const STATUSES: AssignmentStatus[] = ['pending', 'in_progress', 'submitted', 'late', 'overdue'];
/** Lọc bài theo loại và trạng thái, lưu trên địa chỉ trang */
export function useAssignmentFilters() {
  const [kind, setKind] = useParamState('loai', '');
  const [status, setStatus] = useParamState('tt', '');
  const clear = useClearParams('loai', 'tt');
  const byKind = (l: Assignment[]) => l.filter((a) => !kind || a.kind === kind);
  return { kind, setKind, status, setStatus, clear, byKind, active: Number(!!kind) + Number(!!status), apply: (l: Assignment[]) => byKind(l).filter((a) => !status || a.status === status) };
}
export function AssignmentFilters({ list }: { list: Assignment[] }) {
  const f = useAssignmentFilters();
  const inKind = f.byKind(list);
  return (
    <>
      <Slicer
        label="Trạng thái"
        value={f.status}
        onChange={f.setStatus}
        options={[{ value: '', label: 'Tất cả', count: inKind.length }, ...STATUSES.map((s) => ({ value: s as string, label: STATUS_LABELS[s], icon: <StatusIcon status={s} />, count: inKind.filter((a) => a.status === s).length }))]}
      />
      <Slicer
        label="Loại bài"
        value={f.kind}
        onChange={f.setKind}
        options={[
          { value: '', label: 'Tất cả bài' },
          { value: 'homework', label: 'Về nhà' },
          { value: 'classwork', label: 'Trên lớp' },
        ]}
      />
    </>
  );
}

export const useStudentAssignments = (studentId: string, enabled = true) => useQuery({ queryKey: ['assignments', { studentId }], queryFn: () => api.assignments.list({ studentId }), enabled: enabled && !!studentId });

export function StudentAssignments({ studentId, resultPath, printPath }: { studentId: string; resultPath: (attemptId: string) => string; printPath?: (assignmentId: string) => string }) {
  const q = useStudentAssignments(studentId);
  const f = useAssignmentFilters();
  return (
    <Async q={q} skeleton={<ListSkeleton rows={5} className="h-14" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState icon={<ListChecks size={34} aria-hidden />} title="Chưa có bài nào" hint="Bài được giao sẽ hiện ở đây cùng trạng thái và điểm." />}>
      {(d) => {
        const list = f.apply(d.assignments);
        if (!list.length) return <EmptyState title="Không có bài nào khớp bộ lọc" hint="Chọn trạng thái hoặc loại bài khác." />;
        return (
          <Fit items={list} row={60} gap={8} minCol={520} resetKey={f.kind + f.status} unit="bài">
            {(slice, { cols }) => (
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {slice.map((a) => (
                  <AssignmentRow key={a.id} a={a} printTo={printPath?.(a.id)} viewTo={a.attemptId && (a.status === 'submitted' || a.status === 'late') ? resultPath(a.attemptId) : null} />
                ))}
              </div>
            )}
          </Fit>
        );
      }}
    </Async>
  );
}

export function SessionCard({ s, showStudent, actions, footer }: { s: Session; showStudent?: boolean; actions?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Card raised={false} className={cx('flex gap-3.5 !p-3.5', s.status === 'cancelled' && 'opacity-70')}>
      <div className="w-14 shrink-0 self-start overflow-hidden rounded-xl border border-line text-center" aria-hidden>
        <p className="bg-primary py-0.5 text-xs font-semibold text-on-primary">Th {Number(s.date.slice(5, 7))}</p>
        <p className="py-1 text-xl font-bold tnum">{Number(s.date.slice(8, 10))}</p>
      </div>
      <div className="grid min-w-0 flex-1 gap-1.5">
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
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <Clock size={16} aria-hidden /> {s.durationMin} phút
      </p>
      {footer}
      </div>
    </Card>
  );
}
