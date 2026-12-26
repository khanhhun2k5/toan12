// Hộp thoại giao một đề có sẵn: chọn học sinh (nhiều), loại, hạn nộp, ghi chú.
import { t } from '@toan12/shared';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AssignmentKind } from '@toan12/shared';
import { api } from '../../lib/api';
import { fromLocalInput } from '../../lib/format';
import { Button, FormErrors } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { AssignFields, StudentPicker, assignedText, defaultAssignOptions, dueError, type AssignOptions } from '../../features/assign/AssignFields';

/** preset: chọn sẵn học sinh + loại bài (giao phiếu của một buổi học). */
export function AssignDialog({ exam, onClose, preset }: { exam: { id: string; title: string } | null; onClose: () => void; preset?: { studentId: string; kind: AssignmentKind } }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [opts, setOpts] = useState<AssignOptions>(defaultAssignOptions);
  useEffect(() => {
    if (exam && preset) {
      setPicked(new Set([preset.studentId]));
      setOpts((o) => ({ ...o, kind: preset.kind }));
    }
  }, [exam?.id, preset?.studentId, preset?.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const given = useQuery({ queryKey: ['assignments', { examId: exam?.id }], queryFn: () => api.assignments.list({ examId: exam!.id }), enabled: !!exam });

  const send = useMutation({
    mutationFn: () =>
      api.assignments.create({ examId: exam!.id, studentIds: [...picked], kind: opts.kind, oralReview: opts.oralReview, allowPause: opts.allowPause, dueAt: fromLocalInput(opts.due), note: opts.note.trim() || undefined }),
    onSuccess: (r) => {
      toast.success(assignedText(r.assignments.length, opts.due));
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
      setPicked(new Set());
      setOpts(defaultAssignOptions());
      onClose();
    },
  });

  return (
    <Dialog
      open={!!exam}
      onClose={onClose}
      wide
      title={t('Giao bài: {0}', exam?.title ?? '')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => send.mutate()} loading={send.isPending} disabled={picked.size === 0 || !!dueError(opts.due)}>
            {picked.size ? t('Giao cho {0} học sinh', picked.size) : t('Chọn học sinh để giao')}
          </Button>
        </>
      }
    >
      <div className="grid items-start gap-4 md:grid-cols-2">
        <StudentPicker picked={picked} onChange={setPicked} enabled={!!exam} given={given.data?.assignments} />
        <div className="grid gap-3">
          <AssignFields value={opts} onChange={setOpts} />
        </div>
      </div>
      <FormErrors error={send.error} />
    </Dialog>
  );
}
