// Hộp thoại giao bài: chọn học sinh (nhiều), loại, hạn nộp, ghi chú.
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AssignmentKind } from '@toan12/shared';
import { api } from '../../lib/api';
import { fromLocalInput } from '../../lib/format';
import { Button, EmptyState, ErrorState, Field, FormErrors, ListSkeleton, Segmented, TextArea, TextInput } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';

/** preset: chọn sẵn học sinh + loại bài (giao phiếu bài tập của một buổi học). */
export function AssignDialog({ exam, onClose, preset }: { exam: { id: string; title: string } | null; onClose: () => void; preset?: { studentId: string; kind: AssignmentKind } }) {
  const qc = useQueryClient();
  const toast = useToast();
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students, enabled: !!exam });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [kind, setKind] = useState<AssignmentKind>('homework');
  const [due, setDue] = useState('');
  const [oralReview, setOralReview] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (exam && preset) {
      setPicked(new Set([preset.studentId]));
      setKind(preset.kind);
    }
  }, [exam?.id, preset?.studentId, preset?.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useMutation({
    mutationFn: () => api.assignments.create({ examId: exam!.id, studentIds: [...picked], kind, oralReview, dueAt: fromLocalInput(due), note: note.trim() || undefined }),
    onSuccess: (r) => {
      toast.success(`Đã giao bài cho ${r.assignments.length} học sinh.`);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
      setPicked(new Set());
      setNote('');
      setOralReview(false);
      setDue('');
      onClose();
    },
  });

  const list = (students.data ?? []).filter((s) => s.active);
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <Dialog
      open={!!exam}
      onClose={onClose}
      title={`Giao bài: ${exam?.title ?? ''}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => send.mutate()} loading={send.isPending} disabled={picked.size === 0}>
            Giao cho {picked.size} học sinh
          </Button>
        </>
      }
    >
      <Field label="Học sinh" group>
        {students.isPending ? (
          <ListSkeleton rows={3} className="h-10" />
        ) : students.isError ? (
          <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title="Chưa có học sinh" hint="Thêm học sinh ở mục Học sinh trước khi giao bài." />
        ) : (
          <ul className="grid max-h-56 gap-1 overflow-y-auto rounded-xl border border-line p-1.5">
            {list.map((s) => (
              <li key={s.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 hover:bg-primary-soft">
                  <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="size-5 accent-[var(--primary)]" />
                  <span className="font-medium">{s.displayName}</span>
                  {s.school && <span className="text-sm text-muted">{s.school}</span>}
                </label>
              </li>
            ))}
          </ul>
        )}
      </Field>
      {list.length > 1 && (
        <div>
          <Button variant="ghost" small onClick={() => setPicked(picked.size === list.length ? new Set() : new Set(list.map((s) => s.id)))}>
            {picked.size === list.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Button>
        </div>
      )}
      <Field label="Loại bài" group>
        <Segmented
          label="Loại bài"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'homework', label: 'Bài về nhà' },
            { value: 'classwork', label: 'Làm trên lớp' },
          ]}
        />
      </Field>
      <Field label="Hạn nộp" hint="Để trống nếu không có hạn.">
        <TextInput type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      </Field>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={oralReview} onChange={(e) => setOralReview(e.target.checked)} className="size-5" />
        Hỏi lại một câu đã làm đúng vào đầu buổi sau
      </label>
      <Field label="Ghi chú cho học sinh">
        <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Field>
      <FormErrors error={send.error} />
    </Dialog>
  );
}
