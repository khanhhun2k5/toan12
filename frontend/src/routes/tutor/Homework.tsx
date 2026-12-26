// Theo dõi bài đã giao (về nhà và trên lớp): bộ lọc ở dải trái, bảng tự chia trang cho vừa màn hình.
import { t } from '@toan12/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarBlank, Lightning, PauseCircle, ShieldWarning, Trash, ClipboardText } from '../../components/icons';
import type { Assignment } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fromLocalInput, toLocalInput } from '../../lib/format';
import { Async, Button, Card, Chip, EmptyState, FormErrors, IconButton, IconTile, LinkButton, ListSkeleton, ScoreRing, Select, cx } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { CheckRow, DueField, dueError } from '../../features/assign/AssignFields';
import { StatusChip } from '../../components/badges';
import { Fit, Page, PanelField } from '../../components/layout';
import { AssignmentFilters, useAssignmentFilters } from '../../components/lists';
import { useClearParams, useNoScroll, useParamState } from '../../lib/hooks';
import { useToast } from '../../components/Toast';

export function Homework() {
  const qc = useQueryClient();
  const toast = useToast();
  const [studentId, setStudentId] = useParamState('hs');
  const filters = useAssignmentFilters();
  const clear = useClearParams('hs', 'loai', 'tt');
  const [del, setDel] = useState<Assignment | null>(null);
  const [edit, setEdit] = useState<Assignment | null>(null);

  const fit = useNoScroll();
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  // Tải theo học sinh, lọc loại và trạng thái ở client để số lượng trong bộ lọc luôn đủ
  const q = useQuery({ queryKey: ['assignments', { studentId, kind: '' }], queryFn: () => api.assignments.list({ studentId, kind: '' }), placeholderData: keepPreviousData });

  const remove = useMutation({
    mutationFn: (id: string) => api.assignments.remove(id),
    onSuccess: () => {
      toast.success(t('Đã xoá bài đã giao.'));
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Page
      icon={ClipboardText}
      title={t('Bài đã giao')}
      actions={
        <LinkButton small to="/t/quick" variant="primary">
          <Lightning size={18} aria-hidden />{t(' Ra đề nhanh')}
        </LinkButton>
      }
      panel={{
        active: filters.active + Number(!!studentId),
        onClear: clear,
        children: (
          <>
            <PanelField label={t('Học sinh')}>
              <Select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">{t('Tất cả học sinh')}</option>
                {students.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.displayName}
                  </option>
                ))}
              </Select>
            </PanelField>
            <AssignmentFilters list={q.data?.assignments ?? []} />
          </>
        ),
      }}
    >
      <Async q={q} skeleton={<ListSkeleton rows={7} className="h-11" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title={t('Chưa có bài nào được giao')} hint={t('Ra đề nhanh từ ngân hàng câu hỏi, hoặc vào mục Đề và bấm Giao bài.')} />}>
        {(d) => {
          const list = filters.apply(d.assignments);
          if (!list.length) return <EmptyState title={t('Không có bài nào khớp bộ lọc')} hint={t('Chọn trạng thái hoặc loại bài khác.')} />;
          return (
            <Card className="flex min-w-0 flex-col !border-0 !bg-transparent !p-0 !shadow-none fit:min-h-0 fit:flex-1 fit:!border fit:!bg-surface fit:!px-3 fit:!py-1.5" raised={false}>
              <Fit remember="bai" items={list} row={46} head={34} mobile={8} resetKey={studentId + filters.kind + filters.status} unit={t('bài')}>
                {(slice) =>
                  !fit ? (
                    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
                      {slice.map((a) => (
                        <li key={a.id}>
                          <Card raised={false} className="flex items-center gap-3 !px-3 !py-2">
                            {a.score10 !== null ? <ScoreRing score={a.score10} size={44} /> : <IconTile icon={ClipboardText} tone={a.status === 'overdue' ? 'bad' : 'primary'} />}
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{a.studentName}</p>
                              <p className="truncate text-sm">{a.examTitle}</p>
                              <p className={cx('truncate text-[13px] tnum', a.status === 'overdue' ? 'text-bad' : 'text-muted')}>{a.dueAt ? t('Hạn ') + fmtDateTime(a.dueAt) : t('Không có hạn')}</p>
                              {(a.status !== 'submitted' || a.integrityCount > 0) && (
                                <div className="mt-0.5 flex flex-wrap gap-1">
                                  <StatusCell a={a} />
                                </div>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center">
                              <RowActions a={a} onEdit={setEdit} onDelete={setDel} />
                            </div>
                          </Card>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <table className="w-full table-fixed text-left text-sm">
                      <thead className="text-xs text-muted">
                        <tr className="h-[34px]">
                          <th className="w-[16%] font-medium">{t('Học sinh')}</th>
                          <th className="font-medium">{t('Đề')}</th>
                          <th className="w-34 font-medium">{t('Giao lúc')}</th>
                          <th className="w-34 font-medium">{t('Hạn')}</th>
                          <th className="w-[20%] font-medium">{t('Trạng thái')}</th>
                          <th className="w-14 font-medium">{t('Điểm')}</th>
                          <th className="w-28 font-medium">
                            <span className="sr-only">{t('Thao tác')}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {slice.map((a) => (
                          <tr key={a.id} className="h-[46px] border-t border-line">
                            <td className="truncate pr-2 font-medium" title={a.studentName}>
                              {a.studentName}
                            </td>
                            <td className="truncate pr-2" title={a.examTitle}>
                              {a.examTitle}
                            </td>
                            <td className="truncate text-[13px] text-muted tnum">{fmtDateTime(a.assignedAt)}</td>
                            <td className={cx('truncate text-[13px] tnum', a.status === 'overdue' ? 'text-bad' : 'text-muted')}>{a.dueAt ? fmtDateTime(a.dueAt) : t('Không có hạn')}</td>
                            <td>
                              <div className="flex max-h-[42px] flex-wrap items-center gap-1 overflow-hidden">
                                <StatusCell a={a} />
                              </div>
                            </td>
                            <td>{a.score10 !== null && <ScoreRing score={a.score10} size={38} />}</td>
                            <td>
                              <div className="flex items-center justify-end">
                                <RowActions a={a} onEdit={setEdit} onDelete={setDel} />
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                }
              </Fit>
            </Card>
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
        title={t('Xoá bài đã giao?')}
        confirmLabel={t('Xoá')}
        message={t('Bài "{0}" của {1} sẽ bị ẩn khỏi danh sách.', del?.examTitle ?? '', del?.studentName ?? '')}
      />
    </Page>
  );
}

const isDone = (a: Assignment) => a.status === 'submitted' || a.status === 'late';

function StatusCell({ a }: { a: Assignment }) {
  return (
    <>
      <StatusChip status={a.status} />
      {a.paused && (
        <Chip>
          <PauseCircle size={14} weight="fill" aria-hidden />{t(' Đang tạm dừng')}
        </Chip>
      )}
      {a.integrityCount > 0 && (
        <Chip tone="warn">
          <ShieldWarning size={14} weight="fill" aria-hidden />{t(' {0} cảnh báo', a.integrityCount)}
        </Chip>
      )}
    </>
  );
}

function RowActions({ a, onEdit, onDelete }: { a: Assignment; onEdit: (a: Assignment) => void; onDelete: (a: Assignment) => void }) {
  return (
    <>
      {isDone(a) && a.attemptId ? (
        <Link to={`/t/result/${a.attemptId}`} aria-label={t('Xem bài {0} của {1}', a.examTitle, a.studentName)} className="inline-flex min-h-10 items-center whitespace-nowrap px-1 font-semibold text-primary hover:underline">
          {t('Xem bài')}
        </Link>
      ) : (
        <IconButton label={t('Đổi hạn nộp {0} của {1}', a.examTitle, a.studentName)} onClick={() => onEdit(a)}>
          <CalendarBlank size={18} aria-hidden />
        </IconButton>
      )}
      <IconButton label={t('Xoá {0} đã giao cho {1}', a.examTitle, a.studentName)} onClick={() => onDelete(a)}>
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
      toast.success(t('Đã cập nhật bài đã giao.'));
      void qc.invalidateQueries({ queryKey: ['sessions'] });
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
      title={t('Sửa bài đã giao')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={badDue}>
            {t('Lưu')}
          </Button>
        </>
      }
    >
      <p>
        <b>{a.examTitle}</b>, {a.studentName}
      </p>
      <DueField value={due} onChange={setDue} />
      <CheckRow checked={allowPause} onChange={setAllowPause} label={t('Cho phép tạm dừng khi làm bài')} />
      <FormErrors error={save.error} />
    </Dialog>
  );
}
