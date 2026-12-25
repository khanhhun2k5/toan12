// Buổi học: lịch cả tháng, chi tiết buổi đang chọn, form ghi / sửa buổi học.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GearSix, PencilSimple, Plus, Star, Trash, CalendarCheck } from '../../components/icons';
import { nearestTeachingDate, teachingOn, validateSession, vnDate, vnMonth, type TeachingDay, type Session, type SessionInput } from '@toan12/shared';
import { api } from '../../lib/api';
import { useClearParams, useParamState } from '../../lib/hooks';
import { Async, Button, EmptyState, ErrorState, Field, FormErrors, IconButton, ListSkeleton, Segmented, Select, TextArea, TextInput, cx } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { MonthPicker, PhoneMonth } from '../../components/MonthPicker';
import { Page, Slicer } from '../../components/layout';
import { SessionMonth } from '../../components/SessionMonth';
import { DatePicker, TimeSelect } from '../../components/DatePicker';
import { ScheduleForm, scheduleText, useSettings } from '../../features/schedule';
import { useToast } from '../../components/Toast';
import { SessionSheets } from './SessionSheets';

type FormState = { edit: Session | null; preset?: Partial<SessionInput> };
const COLORS = 6;

export function Sessions() {
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [month, setMonth] = useParamState('thang', vnMonth());
  const [student, setStudent] = useParamState('hs');
  const [status, setStatus] = useParamState('tt');
  const clear = useClearParams('hs', 'tt');
  const [form, setForm] = useState<FormState | null>(null);
  const [editPlan, setEditPlan] = useState(false);
  const [del, setDel] = useState<Session | null>(null);

  // /t/sessions?new=1 mở sẵn form (lối tắt ở trang Tổng quan)
  useEffect(() => {
    if (params.get('new')) {
      setForm({ edit: null });
      setParams((old) => { const n = new URLSearchParams(old); n.delete('new'); return n; }, { replace: true });
    }
  }, [params, setParams]);

  const q = useQuery({ queryKey: ['sessions', { studentId: '', month }], queryFn: () => api.sessions.list({ month }) });
  const all = q.data?.sessions ?? [];
  const settings = useSettings();
  const days = settings.data?.teachingDays;
  // Màu theo danh sách mọi học sinh nên không đổi khi sang tháng khác
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const order = (students.data ?? []).map((s) => s.id).sort();
  const colorOf = (id: string) => `var(--who-${(Math.max(0, order.indexOf(id)) % COLORS) + 1})`;
  const add = (date: string, cancelled?: boolean) => setForm({ edit: null, preset: { date, startTime: (days && teachingOn(days, date)?.time) ?? null, status: cancelled ? 'cancelled' : 'done' } });
  const names = [...new Map(all.map((s) => [s.studentId, s.studentName]))];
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

  return (
    <Page
      icon={CalendarCheck}
      title="Buổi học"
      actions={
        <Button small onClick={() => setForm({ edit: null })}>
          <Plus size={18} aria-hidden /> Ghi buổi học
        </Button>
      }
      panel={{
        active: Number(!!student) + Number(!!status),
        onClear: clear,
        children: (
          <>
            <div className="hidden fit:block">
              <MonthPicker month={month} onChange={setMonth} />
            </div>
            <div className="grid gap-1">
              <p className="text-xs font-semibold text-muted">Lịch cố định</p>
              <Button variant="secondary" small className="!min-h-9 !justify-between !px-2 !text-[13px] pointer-coarse:!min-h-11" aria-label={`Đổi lịch dạy cố định, đang là ${scheduleText(days ?? [])}`} onClick={() => setEditPlan(true)}>
                <span className="truncate">{days ? scheduleText(days) : '...'}</span>
                <GearSix size={16} className="shrink-0 text-primary" aria-hidden />
              </Button>
            </div>
            <Slicer
              label="Học sinh"
              value={student}
              onChange={setStudent}
              options={[{ value: '', label: 'Tất cả', count: all.length }, ...names.map(([id, name]) => ({ value: id, label: name, icon: <span className="size-2.5 shrink-0 rounded-full" style={{ background: colorOf(id) }} aria-hidden />, count: all.filter((s) => s.studentId === id).length }))]}
            />
            <Slicer
              label="Trạng thái"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'Tất cả' },
                { value: 'done', label: 'Đã học', count: all.filter((s) => s.status === 'done').length },
                { value: 'cancelled', label: 'Đã huỷ', count: all.filter((s) => s.status === 'cancelled').length },
              ]}
            />
          </>
        ),
      }}
    >
      <PhoneMonth month={month} onChange={setMonth} />
      <Async q={q} skeleton={<ListSkeleton rows={4} className="h-24" />}>
        {() => (
          <SessionMonth
            month={month}
            sessions={all.filter((s) => (!student || s.studentId === student) && (!status || s.status === status))}
            showStudent
            colorOf={colorOf}
            plan={days && { days, busy: new Set(all.map((s) => s.date)), onAdd: add }}
            empty={<EmptyState title="Tháng này chưa có buổi học" hint="Ghi buổi học sau mỗi buổi dạy để tính lương và báo phụ huynh." action={<Button onClick={() => setForm({ edit: null })}>Ghi buổi học</Button>} />}
            footer={(s) => <SessionSheets key={s.id} s={s} />}
            actions={(s) => (
              <>
                <IconButton label="Sửa buổi học" className="!size-9 pointer-coarse:!size-11" onClick={() => setForm({ edit: s })}>
                  <PencilSimple size={18} aria-hidden />
                </IconButton>
                <IconButton label="Xoá buổi học" className="!size-9 pointer-coarse:!size-11" onClick={() => setDel(s)}>
                  <Trash size={18} aria-hidden />
                </IconButton>
              </>
            )}
          />
        )}
      </Async>
      <SessionForm state={form} days={days ?? []} onClose={() => setForm(null)} />
      <Dialog open={editPlan} onClose={() => setEditPlan(false)} title="Lịch dạy cố định">
        <ScheduleForm onSaved={() => setEditPlan(false)} />
      </Dialog>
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
    </Page>
  );
}

/** Mặc định là ngày dạy gần nhất theo lịch cố định (hôm nay nếu hôm nay có dạy) */
function blank(days: TeachingDay[]): SessionInput {
  const date = nearestTeachingDate(days, vnDate(), -1) ?? vnDate();
  return { studentId: '', date, startTime: teachingOn(days, date)?.time ?? null, durationMin: 90, topic: '', content: '', tutorNote: '', rating: null, status: 'done' };
}

function SessionForm({ state, days, onClose }: { state: FormState | null; days: TeachingDay[]; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students, enabled: !!state });
  const [f, setF] = useState<SessionInput>(() => blank(days));
  const [errors, setErrors] = useState<string[] | null>(null);

  useEffect(() => {
    if (!state) return;
    setErrors(null);
    setF(state.edit ? { ...state.edit } : { ...blank(days), ...state.preset });
    // Lịch cố định tải xong sau khi mở form thì điền lại ngày mặc định
  }, [state, days.length]); // eslint-disable-line react-hooks/exhaustive-deps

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
        <Field label="Ngày học" group>
          <DatePicker label="Ngày học" value={f.date} onChange={(v) => set('date', v)} />
        </Field>
        <Field label="Giờ bắt đầu" group>
          <TimeSelect optional label="Giờ bắt đầu" value={f.startTime ?? ''} onChange={(v) => set('startTime', v || null)} />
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
