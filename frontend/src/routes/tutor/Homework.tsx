// Theo dõi bài về nhà: lọc theo học sinh / trạng thái / loại, thanh tổng hợp bấm để lọc.
import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldWarning, Trash } from '@phosphor-icons/react';
import { STATUS_LABELS, type Assignment, type AssignmentKind, type AssignmentStatus } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtScore } from '../../lib/format';
import { Async, Card, Chip, EmptyState, FilterChip, IconButton, ListSkeleton, PageHeader, Select, cx } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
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
      <PageHeader title="Bài về nhà" subtitle="Theo dõi bài đã giao cho từng học sinh." />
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

      <Async q={q} skeleton={<ListSkeleton rows={5} className="h-14" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title="Chưa có bài nào được giao" hint="Vào mục Đề, chọn một đề rồi bấm Giao bài." />}>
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
                <Card className="overflow-x-auto !p-0">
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
                              <StatusChip status={a.status} />
                              {a.integrityCount > 0 && (
                                <Chip tone="warn">
                                  <ShieldWarning size={14} weight="fill" aria-hidden /> {a.integrityCount} cảnh báo
                                </Chip>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tnum">{a.score10 === null ? '' : fmtScore(a.score10)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              {a.attemptId && (a.status === 'submitted' || a.status === 'late') && (
                                <Link to={`/t/result/${a.attemptId}`} className="font-semibold text-primary hover:underline">
                                  Xem bài
                                </Link>
                              )}
                              <IconButton label="Xoá bài đã giao" onClick={() => setDel(a)}>
                                <Trash size={18} aria-hidden />
                              </IconButton>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              )}
            </>
          );
        }}
      </Async>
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
