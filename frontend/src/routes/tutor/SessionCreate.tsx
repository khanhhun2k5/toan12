// Ghi buổi học mới ngay trong khung bên phải của lịch, cùng bố cục với khung sửa buổi học.
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nearestTeachingDate, teachingOn, validateSession, vnDate, type Session, type SessionInput, type TeachingDay, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { useNoScroll } from '../../lib/hooks';
import { X } from '../../components/icons';
import { Button, ErrorState, Field, FormErrors, IconButton, Select, TextArea, TextInput, cx } from '../../components/ui';
import { DatePicker, TimeSelect } from '../../components/DatePicker';
import { FILL_SCROLL } from '../../components/layout';
import { useToast } from '../../components/Toast';
import { StarInput } from './SessionEditor';

/** Mặc định là ngày dạy gần nhất theo lịch cố định (hôm nay nếu hôm nay có dạy) */
export function blankSession(days: TeachingDay[], on?: string, studentId = ''): SessionInput {
  const date = on ?? nearestTeachingDate(days, vnDate(), -1) ?? vnDate();
  return { studentId, date, startTime: teachingOn(days, date)?.time ?? null, durationMin: 90, topic: '', content: '', tutorNote: '', rating: null, status: 'done' };
}

/** `value` do trang giữ: bấm sang ngày khác trên lịch thì chữ đang gõ vẫn còn */
export function SessionCreate({ value: f, onChange, onClose, onCreated }: { value: SessionInput; onChange: (v: SessionInput) => void; onClose: () => void; onCreated: (s: Session) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const fit = useNoScroll();
  const box = useRef<HTMLFormElement>(null);
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const active = students.data?.filter((s) => s.active || s.id === f.studentId) ?? [];
  const [errors, setErrors] = useState<string[] | null>(null);
  // Chỉ dạy một em thì khỏi phải chọn
  const studentId = f.studentId || (active.length === 1 ? active[0]!.id : '');

  // Điện thoại: khung ghi nằm dưới lịch, đưa vào tầm nhìn khi vừa mở
  useEffect(() => {
    if (!fit) box.current?.scrollIntoView({ block: 'start' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: (v: SessionInput) => api.sessions.create(v),
    onSuccess: ({ session }) => {
      toast.success(t('Đã ghi buổi học.'));
      for (const key of ['salary', 'salary-history', 'salary-student', 'fee-report', 'overview', 'stats']) void qc.invalidateQueries({ queryKey: [key] });
      onCreated(session);
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });
  const set = <K extends keyof SessionInput>(k: K, v: SessionInput[K]) => onChange({ ...f, [k]: v });
  const submit = () => {
    const v = validateSession({ ...f, studentId });
    if (!v.ok) return setErrors(v.errors);
    setErrors(null);
    save.mutate(v.value);
  };

  return (
    <form
      ref={box}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex min-w-0 scroll-mt-16 flex-col gap-2 fit:min-h-0 fit:flex-1"
    >
      <div className="flex shrink-0 items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate font-semibold">{f.status === 'cancelled' ? t('Báo huỷ buổi') : t('Ghi buổi học')}</h2>
        <IconButton label={t('Đóng')} className="!size-9 pointer-coarse:!size-11" onClick={onClose}>
          <X size={18} aria-hidden />
        </IconButton>
      </div>
      <div className={cx(FILL_SCROLL, 'grid grid-cols-2 content-start gap-x-2.5 gap-y-2 fit:-mx-1 fit:px-1 fit:pb-1')}>
        <Field label={t('Học sinh')}>
          <Select className="!pl-2.5 !pr-1" value={studentId} onChange={(e) => set('studentId', e.target.value)} disabled={students.isPending}>
            <option value="">{students.isPending ? t('Đang tải...') : t('Chọn học sinh')}</option>
            {active.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Trạng thái')}>
          <Select className="!pl-2.5 !pr-1" value={f.status} onChange={(e) => set('status', e.target.value as SessionInput['status'])}>
            <option value="done">{t('Đã học')}</option>
            <option value="cancelled">{t('Huỷ buổi')}</option>
          </Select>
        </Field>
        {students.isError && (
          <div className="col-span-2">
            <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
          </div>
        )}
        <Field label={t('Ngày học')} group>
          <DatePicker label={t('Ngày học')} value={f.date} onChange={(v) => v && set('date', v)} />
        </Field>
        <Field label={t('Giờ bắt đầu')} group>
          <TimeSelect fill optional label={t('Giờ bắt đầu')} value={f.startTime ?? ''} onChange={(v) => set('startTime', v || null)} />
        </Field>
        <Field label={t('Số phút')}>
          <TextInput type="number" inputMode="numeric" min={15} max={600} step={15} value={f.durationMin || ''} onChange={(e) => set('durationMin', Number(e.target.value))} />
        </Field>
        <Field label={t('Tinh thần')} group>
          <StarInput small value={f.rating} onChange={(v) => set('rating', v)} />
        </Field>
        <Field label={t('Chủ đề')} className="col-span-2">
          <TextInput value={f.topic} onChange={(e) => set('topic', e.target.value)} maxLength={200} />
        </Field>
        <Field label={t('Nội dung đã dạy')} className="col-span-2">
          <TextArea rows={2} className="block field-sizing-content fit:!py-1.5" value={f.content} onChange={(e) => set('content', e.target.value)} />
        </Field>
        <Field label={t('Nhận xét gửi phụ huynh')} className="col-span-2">
          <TextArea rows={2} className="block field-sizing-content fit:!py-1.5" value={f.tutorNote} onChange={(e) => set('tutorNote', e.target.value)} />
        </Field>
      </div>
      {errors && <FormErrors error={{ errors }} />}
      <Button type="submit" small loading={save.isPending} className="shrink-0">
        {t('Lưu buổi học')}
      </Button>
    </form>
  );
}
