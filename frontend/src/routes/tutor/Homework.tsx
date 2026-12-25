// Theo dõi bài đã giao (về nhà và trên lớp): lọc theo học sinh / trạng thái / loại, thanh tổng hợp bấm để lọc.
import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarBlank, PauseCircle, ShieldWarning, Trash } from '@phosphor-icons/react';
import { STATUS_LABELS, type Assignment, type AssignmentKind, type AssignmentStatus } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtScore, fromLocalInput, toLocalInput } from '../../lib/format';
import { Async, Button, Card, Chip, EmptyState, FilterChip, FormErrors, IconButton, LinkButton, ListSkeleton, PageHeader, Select, cx } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { CheckRow, DueField, dueError } from '../../features/assign/AssignFields';
import { StatusChip } from '../../components/badges';
import { useToast } from '../../components/Toast';

const STATUSES: AssignmentStatus[] = ['pending', 'in_progress', 'submitted', 'late', 'overdue'];

export function Homework() {
  const qc = useQueryClient();
  const toast = useToast();
  const [studentId, setStudentId] = useState('');
  const [kind, setKind] = useState<AssignmentKind | ''>('');
  const [status, setStatus] = useState<AssignmentStatus | ''>('');
  const [del, setDel] = useState<Assignment | null>(null);
  const [edit, setEdit] = useState<Assignment | null>(null);

  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  // Tải theo học sinh + loại, lọc trạng thái ở client để thanh tổng hợp luôn đủ số liệu
  const q = useQuery({ queryKey: ['assignments', { studentId, kind }], queryFn: () => api.assignments.list({ studentId, kind }) });

  const remove = useMutation({
    mutationFn: (id: string) => api.assignments.remove(id),
    onSuccess: () => {
      toast.success('Đã xoá bài đã giao.');
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Bài đã giao" subtitle="Bài về nhà và bài trên lớp của từng học sinh." actions={<LinkButton to="/t/quick" variant="primary">Ra đề nhanh</LinkButton>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Học sinh</span>
          <Select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Tất cả học sinh</option>
            {students.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName}
              </option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Loại</span>
          <Select value={kind} onChange={(e) => setKind(e.target.value as AssignmentKind | '')}>
            <option value="">Tất cả</option>
            <option value="homework">Bài về nhà</option>
            <option value="classwork">Làm trên lớp</option>
          </Select>
        </label>
      </div>

      <Async q={q} skeleton={<ListSkeleton rows={5} className="h-14" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title="Chưa có bài nào được giao" hint="Ra đề nhanh từ ngân hàng câu hỏi, hoặc vào mục Đề và bấm Giao bài." />}>
        {(d) => {
          const count = (s: AssignmentStatus) => d.assignments.filter((a) => a.status === s).length;
          const list = status ? d.assignments.filter((a) => a.status === status) : d.assignments;
          return (
            <>
              <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái">
                <FilterChip active={status === ''} onClick={() => setStatus('')}>
                  Tất cả ({d.assignments.length})
                </FilterChip>
                {STATUSES.map((s) => (
                  <FilterChip key={s} active={status === s} onClick={() => setStatus(status === s ? '' : s)}>
                    {STATUS_LABELS[s]} ({count(s)})
                  </FilterChip>
                ))}
              </div>
              {list.length === 0 ? (
                <EmptyState title="Không có bài nào ở trạng thái này" hint="Chọn trạng thái khác để xem." />
              ) : (
                <>
                <ul className="grid gap-2.5 md:hidden">
                  {list.map((a) => (
                    <li key={a.id}>
                      <Card raised={false} className="grid gap-2 !p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold">{a.studentName}</p>
                            <p className="break-words">{a.examTitle}</p>
                          </div>
                          {a.score10 !== null && <span className="text-xl font-bold tnum">{fmtScore(a.score10)}</span>}
                        </div>
                        <p className={cx('text-sm tnum', a.status === 'overdue' ? 'text-bad' : 'text-muted')}>{a.dueAt ? 'Hạn ' + fmtDateTime(a.dueAt) : 'Không có hạn'}</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusCell a={a} />
                          <div className="ml-auto flex items-center gap-1">
                            <RowActions a={a} onEdit={setEdit} onDelete={setDel} />
                          </div>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
                <Card className="hidden overflow-x-auto !p-0 md:block">
                  <table className="w-full min-w-[760px] text-left">
                    <thead className="border-b border-line text-sm text-muted">
                      <tr>
                        <th className="px-4 py-3 font-medium">Học sinh</th>
                        <th className="px-4 py-3 font-medium">Đề</th>
                        <th className="px-4 py-3 font-medium">Giao lúc</th>
                        <th className="px-4 py-3 font-medium">Hạn</th>
                        <th className="px-4 py-3 font-medium">Trạng thái</th>
                        <th className="px-4 py-3 text-right font-medium">Điểm</th>
                        <th className="px-4 py-3 font-medium">
                          <span className="sr-only">Thao tác</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((a) => (
                        <tr key={a.id} className="border-b border-line last:border-0">
                          <td className="px-4 py-3 font-medium">{a.studentName}</td>
                          <td className="max-w-56 truncate px-4 py-3">{a.examTitle}</td>
                          <td className="px-4 py-3 text-sm text-muted tnum">{fmtDateTime(a.assignedAt)}</td>
                          <td className={cx('px-4 py-3 text-sm tnum', a.status === 'overdue' ? 'text-bad' : 'text-muted')}>{a.dueAt ? fmtDateTime(a.dueAt) : 'Không có hạn'}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusCell a={a} />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tnum">{a.score10 === null ? '' : fmtScore(a.score10)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <RowActions a={a} onEdit={setEdit} onDelete={setDel} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
                </>
              )}
            </>
          );
        }}
      </Async>
      {edit && <EditDialog key={edit.id} a={edit} onClose={() => setEdit(null)} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title="Xoá bài đã giao?"
        confirmLabel="Xoá"
        message={`Bài "${del?.examTitle ?? ''}" của ${del?.studentName ?? ''} sẽ bị ẩn khỏi danh sách.`}
      />
    </div>
  );
}

const isDone = (a: Assignment) => a.status === 'submitted' || a.status === 'late';

function StatusCell({ a }: { a: Assignment }) {
  return (
    <>
      <StatusChip status={a.status} />
      {a.paused && (
        <Chip>
          <PauseCircle size={14} weight="fill" aria-hidden /> Đang tạm dừng
        </Chip>
      )}
      {a.integrityCount > 0 && (
        <Chip tone="warn">
          <ShieldWarning size={14} weight="fill" aria-hidden /> {a.integrityCount} cảnh báo
        </Chip>
      )}
    </>
  );
}

function RowActions({ a, onEdit, onDelete }: { a: Assignment; onEdit: (a: Assignment) => void; onDelete: (a: Assignment) => void }) {
  return (
    <>
      {isDone(a) && a.attemptId ? (
        <Link to={`/t/result/${a.attemptId}`} aria-label={`Xem bài ${a.examTitle} của ${a.studentName}`} className="inline-flex min-h-10 items-center whitespace-nowrap px-1 font-semibold text-primary hover:underline">
          Xem bài
        </Link>
      ) : (
        <IconButton label={`Đổi hạn nộp ${a.examTitle} của ${a.studentName}`} onClick={() => onEdit(a)}>
          <CalendarBlank size={18} aria-hidden />
        </IconButton>
      )}
      <IconButton label={`Xoá ${a.examTitle} đã giao cho ${a.studentName}`} onClick={() => onDelete(a)}>
        <Trash size={18} aria-hidden />
      </IconButton>
    </>
  );
}

/** Đổi hạn nộp hoặc quyền tạm dừng của bài chưa nộp, khỏi phải xoá và giao lại. */
function EditDialog({ a, onClose }: { a: Assignment; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [due, setDue] = useState(toLocalInput(a.dueAt));
  const [allowPause, setAllowPause] = useState(a.allowPause);
  const save = useMutation({
    mutationFn: () => api.assignments.update(a.id, { dueAt: fromLocalInput(due), allowPause }),
    onSuccess: () => {
      toast.success('Đã cập nhật bài đã giao.');
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
      onClose();
    },
  });
  // Giữ nguyên hạn đã qua (chỉ đổi quyền tạm dừng) thì không chặn
  const badDue = due !== toLocalInput(a.dueAt) && !!dueError(due);
  return (
    <Dialog
      open
      onClose={onClose}
      title="Sửa bài đã giao"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={badDue}>
            Lưu
          </Button>
        </>
      }
    >
      <p>
        <b>{a.examTitle}</b>, {a.studentName}
      </p>
      <DueField value={due} onChange={setDue} />
      <CheckRow checked={allowPause} onChange={setAllowPause} label="Cho phép tạm dừng khi làm bài" />
      <FormErrors error={save.error} />
    </Dialog>
  );
}
