// Buổi học: chọn tháng, danh sách theo ngày, form ghi / sửa buổi học.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus, Star, Trash } from '@phosphor-icons/react';
import { validateSession, vnDate, vnMonth, type Session, type SessionInput } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDayLong } from '../../lib/format';
import { Async, Button, EmptyState, ErrorState, Field, FormErrors, IconButton, ListSkeleton, PageHeader, Segmented, Select, TextArea, TextInput, cx } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { MonthPicker } from '../../components/MonthPicker';
import { SessionCard } from '../../components/lists';
import { useToast } from '../../components/Toast';
import { SessionSheets } from './SessionSheets';

export function Sessions() {
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [month, setMonth] = useState(vnMonth());
  const [form, setForm] = useState<{ edit: Session | null } | null>(null);
  const [del, setDel] = useState<Session | null>(null);

  // /t/sessions?new=1 mở sẵn form (lối tắt ở trang Tổng quan)
  useEffect(() => {
    if (params.get('new')) {
      setForm({ edit: null });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const q = useQuery({ queryKey: ['sessions', { studentId: '', month }], queryFn: () => api.sessions.list({ month }) });
  const remove = useMutation({
    mutationFn: (id: string) => api.sessions.remove(id),
    onSuccess: () => {
      toast.success('Đã xoá buổi học.');
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      void qc.invalidateQueries({ queryKey: ['salary'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const grouped = useMemo(() => {
    const m = new Map<string, Session[]>();
    for (const s of q.data?.sessions ?? []) m.set(s.date, [...(m.get(s.date) ?? []), s]);
    return [...m].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [q.data]);

  return (
    <div>
      <PageHeader
        title="Buổi học"
        subtitle="Nhật ký các buổi đã dạy, dùng để tính lương và gửi nhận xét cho phụ huynh."
        actions={
          <Button onClick={() => setForm({ edit: null })}>
            <Plus size={20} aria-hidden /> Ghi buổi học
          </Button>
        }
      />
      <div className="mb-4">
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      <Async
        q={q}
        skeleton={<ListSkeleton rows={3} className="h-28" />}
        isEmpty={(d) => d.sessions.length === 0}
        empty={<EmptyState title="Tháng này chưa có buổi học" hint="Ghi buổi học sau mỗi buổi dạy để tính lương và báo phụ huynh." action={<Button onClick={() => setForm({ edit: null })}>Ghi buổi học</Button>} />}
      >
        {() => (
          <div className="grid gap-5">
            {grouped.map(([date, list]) => (
              <section key={date} aria-label={fmtDayLong(date)}>
                <h2 className="mb-2 text-base font-semibold capitalize text-muted">{fmtDayLong(date)}</h2>
                <div className="grid gap-2.5">
                  {list.map((s) => (
                    <SessionCard
                      key={s.id}
                      s={s}
                      showStudent
                      footer={<SessionSheets s={s} />}
                      actions={
                        <>
                          <IconButton label="Sửa buổi học" className="!size-9" onClick={() => setForm({ edit: s })}>
                            <PencilSimple size={18} aria-hidden />
                          </IconButton>
                          <IconButton label="Xoá buổi học" className="!size-9" onClick={() => setDel(s)}>
                            <Trash size={18} aria-hidden />
                          </IconButton>
                        </>
                      }
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </Async>
      <SessionForm state={form} onClose={() => setForm(null)} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title="Xoá buổi học?"
        confirmLabel="Xoá"
        message="Buổi học sẽ không còn được tính vào lương tháng này."
      />
    </div>
  );
}

function blank(): SessionInput {
  return { studentId: '', date: vnDate(), startTime: null, durationMin: 90, topic: '', content: '', tutorNote: '', rating: null, status: 'done' };
}

function SessionForm({ state, onClose }: { state: { edit: Session | null } | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students, enabled: !!state });
  const [f, setF] = useState<SessionInput>(blank());
  const [errors, setErrors] = useState<string[] | null>(null);

  useEffect(() => {
    if (!state) return;
    setErrors(null);
    setF(state.edit ? { ...state.edit } : blank());
  }, [state]);

  const save = useMutation({
    mutationFn: (v: SessionInput) => (state?.edit ? api.sessions.update(state.edit.id, v) : api.sessions.create(v)),
    onSuccess: () => {
      toast.success('Đã lưu buổi học.');
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      void qc.invalidateQueries({ queryKey: ['salary'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      onClose();
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });

  const set = <K extends keyof SessionInput>(k: K, v: SessionInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const submit = () => {
    const v = validateSession(f);
    if (!v.ok) return setErrors(v.errors);
    setErrors(null);
    save.mutate(v.value);
  };

  return (
    <Dialog
      open={!!state}
      onClose={onClose}
      wide
      title={state?.edit ? 'Sửa buổi học' : 'Ghi buổi học'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} loading={save.isPending}>
            Lưu buổi học
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Học sinh" className="sm:col-span-2">
          {students.isError ? (
            <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
          ) : (
            <Select value={f.studentId} onChange={(e) => set('studentId', e.target.value)} disabled={students.isPending}>
              <option value="">{students.isPending ? 'Đang tải...' : 'Chọn học sinh'}</option>
              {students.data?.filter((s) => s.active || s.id === f.studentId).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Ngày học">
          <TextInput type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Giờ bắt đầu">
          <TextInput type="time" value={f.startTime ?? ''} onChange={(e) => set('startTime', e.target.value || null)} />
        </Field>
        <Field label="Thời lượng (phút)">
          <TextInput type="number" min={15} max={600} step={15} value={f.durationMin} onChange={(e) => set('durationMin', Number(e.target.value))} />
        </Field>
        <Field label="Trạng thái" group>
          <Segmented
            label="Trạng thái"
            value={f.status}
            onChange={(v) => set('status', v)}
            options={[
              { value: 'done', label: 'Đã học' },
              { value: 'cancelled', label: 'Huỷ buổi' },
            ]}
          />
        </Field>
        <Field label="Chủ đề" className="sm:col-span-2">
          <TextInput value={f.topic} onChange={(e) => set('topic', e.target.value)} maxLength={200} />
        </Field>
        <Field label="Nội dung đã dạy" className="sm:col-span-2">
          <TextArea rows={3} value={f.content} onChange={(e) => set('content', e.target.value)} />
        </Field>
        <Field label="Nhận xét gửi phụ huynh" className="sm:col-span-2">
          <TextArea rows={3} value={f.tutorNote} onChange={(e) => set('tutorNote', e.target.value)} />
        </Field>
        <Field label="Tinh thần học tập" group className="sm:col-span-2">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Tinh thần học tập từ 1 đến 5 sao">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={f.rating === n}
                aria-label={`${n} sao`}
                onClick={() => set('rating', f.rating === n ? null : n)}
                className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-primary-soft active:scale-95"
              >
                <Star size={28} weight={f.rating !== null && n <= f.rating ? 'fill' : 'regular'} className={cx(f.rating !== null && n <= f.rating ? 'text-reward' : 'text-muted')} aria-hidden />
              </button>
            ))}
          </div>
        </Field>
      </div>
      <FormErrors error={errors ? { errors } : null} />
    </Dialog>
  );
}
