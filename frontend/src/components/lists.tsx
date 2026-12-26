// Danh sách dùng chung giữa các vai trò: bài về nhà của một học sinh, nhật ký buổi học.
import { useQuery } from '@tanstack/react-query';
import { Eye, House, ListChecks, Presentation, Printer, Star } from './icons';
import { STATUS_LABELS, type Assignment, type AssignmentStatus, t } from '@toan12/shared';
import { api } from '../lib/api';
import { dueText, fmtDateTime } from '../lib/format';
import { useClearParams, useParamState } from '../lib/hooks';
import { StatusChip, StatusIcon } from './badges';
import { Fit, Slicer } from './layout';
import { Async, Card, EmptyState, LinkButton, IconTile, ListSkeleton, ScoreRing } from './ui';

export function Stars({ value }: { value: number | null }) {
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={t('Tinh thần {0} trên 5 sao', value)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={16} weight={i <= value ? 'fill' : 'regular'} className={i <= value ? 'text-reward' : 'text-line'} aria-hidden />
      ))}
    </span>
  );
}

/** Đường dẫn xem bài làm theo vai trò */
export function AssignmentRow({ a, viewTo, printTo, showStudent }: { a: Assignment; viewTo?: string | null; printTo?: string; showStudent?: boolean }) {
  return (
    <Card raised={false} className="relative flex items-center gap-3 !px-3 !py-2 fit:h-15 fit:!py-0">
      {a.score10 !== null ? <ScoreRing score={a.score10} size={44} /> : <IconTile icon={a.kind === 'homework' ? House : Presentation} tone={a.status === 'overdue' ? 'bad' : 'primary'} />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold" title={a.examTitle}>{a.examTitle}</p>
        <p className="truncate text-[13px] text-muted">
          {showStudent && <>{a.studentName}, </>}
          {a.kind === 'homework' ? t('Bài về nhà') : t('Trên lớp')}, {a.status === 'submitted' || a.status === 'late' ? t('nộp ') + fmtDateTime(a.submittedAt) : dueText(a.dueAt)}
        </p>
        {/* Đã nộp đúng hạn thì vòng điểm nói đủ, khỏi thêm nhãn */}
        {a.status !== 'submitted' && (
          <span className="mt-0.5 block fit:hidden">
            <StatusChip status={a.status} />
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden fit:inline-flex">
          <StatusChip status={a.status} />
        </span>
        {printTo && (
          <LinkButton to={printTo} small className="relative z-10" aria-label={t('In đề {0}', a.examTitle)}>
            <Printer size={18} aria-hidden /> <span className="hidden fit:inline">{t('In đề')}</span>
          </LinkButton>
        )}
        {viewTo && (
          <LinkButton to={viewTo} small className="phone:border-transparent phone:text-primary phone:after:absolute phone:after:inset-0" aria-label={t('Xem bài {0}', a.examTitle)}>
            <Eye size={18} aria-hidden /> <span className="hidden fit:inline">{t('Xem bài')}</span>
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
        label={t('Trạng thái')}
        value={f.status}
        onChange={f.setStatus}
        options={[{ value: '', label: t('Tất cả'), count: inKind.length }, ...STATUSES.map((s) => ({ value: s as string, label: STATUS_LABELS[s], icon: <StatusIcon status={s} />, count: inKind.filter((a) => a.status === s).length }))]}
      />
      <Slicer
        label={t('Loại bài')}
        value={f.kind}
        onChange={f.setKind}
        options={[
          { value: '', label: t('Tất cả bài') },
          { value: 'homework', label: t('Về nhà') },
          { value: 'classwork', label: t('Trên lớp') },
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
    <Async q={q} skeleton={<ListSkeleton rows={5} className="h-14" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState icon={<ListChecks size={34} aria-hidden />} title={t('Chưa có bài nào')} hint={t('Bài được giao sẽ hiện ở đây cùng trạng thái và điểm.')} />}>
      {(d) => {
        const list = f.apply(d.assignments);
        if (!list.length) return <EmptyState title={t('Không có bài nào khớp bộ lọc')} hint={t('Chọn trạng thái hoặc loại bài khác.')} />;
        return (
          <Fit remember="bai" items={list} row={60} gap={8} minCol={520} resetKey={f.kind + f.status} unit={t('bài')}>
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
