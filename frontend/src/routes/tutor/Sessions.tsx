// Buổi học: lịch cả tháng bên trái; khung bên phải để ghi buổi mới, sửa buổi đang chọn và đặt lịch cố định.
// Dải trái chỉ có bộ lọc.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarStats, Plus, CalendarCheck, X } from '../../components/icons';
import { teachingOn, vnDate, vnMonth, type Session, type SessionInput, t, tMany } from '@toan12/shared';
import { api } from '../../lib/api';
import { useClearParams, useParamState } from '../../lib/hooks';
import { Async, Button, EmptyState, IconButton, ListSkeleton } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { MonthPicker, PhoneMonth } from '../../components/MonthPicker';
import { Page, Slicer } from '../../components/layout';
import { SessionMonth, type PickedDay } from '../../components/SessionMonth';
import { ScheduleForm, scheduleText, useSettings } from '../../features/schedule';
import { useToast } from '../../components/Toast';
import { useUnsavedGuard } from '../../lib/unsaved';
import { SessionCreate, blankSession } from './SessionCreate';
import { SessionEditor } from './SessionEditor';

const COLORS = 6;

export function Sessions() {
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [month, setMonth] = useParamState('thang', vnMonth());
  const [student, setStudent] = useParamState('hs');
  const [status, setStatus] = useParamState('tt');
  const clear = useClearParams('hs', 'tt');
  /** Khung bên phải: đang ghi buổi mới, đặt lịch cố định, hay xem ngày đang chọn (null) */
  const [side, setSide] = useState<'create' | 'plan' | null>(null);
  const [draft, setDraft] = useState<SessionInput | null>(null);
  /** Gia sư đã tự sửa giờ hoặc số phút: không tự điền đè lên nữa */
  const ownTime = useRef(false);
  const typed = !!draft && !!(draft.topic.trim() || draft.content.trim() || draft.tutorNote.trim());
  const guard = useUnsavedGuard(typed);
  const drop = () => {
    ownTime.current = false;
    setDraft(null);
    setSide(null);
  };
  /** Đóng khung ghi: chữ đã gõ còn lấy lại được */
  const discard = () => {
    const old = draft;
    const own = ownTime.current;
    drop();
    if (typed)
      toast.success(t('Đã bỏ buổi đang ghi.'), () => {
        ownTime.current = own;
        setDraft(old);
        setSide('create');
      });
  };
  const [picked, setPicked] = useState<PickedDay | null>(null);
  const [del, setDel] = useState<Session | null>(null);

  const q = useQuery({ queryKey: ['sessions', { studentId: '', month }], queryFn: () => api.sessions.list({ month }) });
  const all = q.data?.sessions ?? [];
  const settings = useSettings();
  const days = settings.data?.teachingDays;
  // Màu theo danh sách mọi học sinh nên không đổi khi sang tháng khác
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const order = (students.data ?? []).map((s) => s.id).sort();
  const colorOf = (id: string) => `var(--who-${(Math.max(0, order.indexOf(id)) % COLORS) + 1})`;
  /** Mở khung ghi buổi. Đang ghi dở thì chỉ đổi ngày, giữ nguyên phần đã gõ. */
  const create = (date?: string, status: SessionInput['status'] = 'done') => {
    const old = draft ?? blankSession(days ?? [], date, student);
    setDraft({ ...old, ...(date && { date, startTime: (days && teachingOn(days, date)?.time) ?? old.startTime }), status });
    setSide('create');
  };
  const pick = (p: PickedDay, empty: boolean) => {
    setPicked(p);
    // Ngày đã qua còn trống: ghi luôn, không phải bấm thêm
    if (empty && p.date <= vnDate()) create(p.date);
    else setSide(null);
  };
  const names = [...new Map(all.map((s) => [s.studentId, s.studentName]))];
  /** Buổi vừa lưu có thể sang tháng khác hoặc không còn khớp bộ lọc: đưa trang tới đúng chỗ của nó */
  const saved = async (n: Session, keep: () => void, open: boolean) => {
    const to = n.date.slice(0, 7);
    if (!open) return void qc.invalidateQueries({ queryKey: ['sessions'] });
    keep();
    if (to !== month) {
      await qc.invalidateQueries({ queryKey: ['sessions'], refetchType: 'none' });
      await qc.fetchQuery({ queryKey: ['sessions', { studentId: '', month: to }], queryFn: () => api.sessions.list({ month: to }) });
    }
    if (to !== month || (student && student !== n.studentId) || (status && status !== n.status)) setParams(
      (old) => {
        const p = new URLSearchParams(old);
        if (to === vnMonth()) p.delete('thang');
        else p.set('thang', to);
        if (student && student !== n.studentId) p.delete('hs');
        if (status && status !== n.status) p.delete('tt');
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
    if (to === month) qc.setQueriesData<{ sessions: Session[] }>({ queryKey: ['sessions'] }, (d) => d && { sessions: d.sessions.map((x) => (x.id === n.id ? n : x)) });
  };
  /** next: ghi tiếp em khác cùng ngày */
  const created = async (n: Session, next: boolean) => {
    await saved(n, () => setPicked({ date: n.date, id: n.id }), true);
    await qc.invalidateQueries({ queryKey: ['sessions'] });
    drop();
    if (next) {
      setDraft({ ...blankSession(days ?? [], n.date), durationMin: n.durationMin });
      setSide('create');
    }
  };

  // ?new=1: lối tắt ở Trang chủ, chờ lịch cố định để điền đúng ngày dạy gần nhất. ?buoi=<mã>: mở từ ô tìm kiếm.
  const wantNew = !!params.get('new') && !settings.isPending;
  const wantId = params.get('buoi');
  const target = all.find((s) => s.id === wantId);
  useEffect(() => {
    if (wantNew) create();
    if (target) {
      setPicked({ date: target.date, id: target.id });
      setSide(null);
    }
    if (wantNew || target) setParams((old) => { const n = new URLSearchParams(old); n.delete('new'); n.delete('buoi'); return n; }, { replace: true });
  }, [wantNew, target]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useMutation({
    mutationFn: (id: string) => api.sessions.remove(id),
    onSuccess: () => {
      toast.success(t('Đã xoá buổi học.'));
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      void qc.invalidateQueries({ queryKey: ['salary'] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sidePane =
    side === 'create' && draft ? (
      <SessionCreate value={draft} onChange={setDraft} onCreated={created}
        ownTime={ownTime}
        onOpen={(s) => {
          setPicked({ date: s.date, id: s.id });
          setSide(null);
        }}
        onClose={discard}
      />
    ) : side === 'plan' ? (
      <>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{t('Lịch dạy cố định')}</h2>
          <IconButton label={t('Đóng')} className="!size-9 pointer-coarse:!size-11" onClick={() => setSide(null)}>
            <X size={18} aria-hidden />
          </IconButton>
        </div>
        <ScheduleForm onSaved={() => setSide(null)} />
      </>
    ) : undefined;

  return (
    <Page
      icon={CalendarCheck}
      title={tMany('Buổi học')}
      actions={
        <>
          <Button small variant="secondary" aria-pressed={side === 'plan'} title={scheduleText(days ?? [])} aria-label={t('Đổi lịch dạy cố định, đang là {0}', scheduleText(days ?? []))} onClick={() => setSide(side === 'plan' ? null : 'plan')}>
            <CalendarStats size={18} aria-hidden />{t(' Lịch cố định')}
          </Button>
          <Button small onClick={() => create()}>
            <Plus size={18} aria-hidden />{t(' Ghi buổi học')}
          </Button>
        </>
      }
      panel={{
        active: Number(!!student) + Number(!!status),
        onClear: clear,
        children: (
          <>
            <div className="hidden fit:block">
              <MonthPicker month={month} onChange={setMonth} />
            </div>
            <Slicer
              label={t('Học sinh')}
              value={student}
              onChange={setStudent}
              options={[{ value: '', label: t('Tất cả'), count: all.length }, ...names.map(([id, name]) => ({ value: id, label: name, icon: <span className="size-2.5 shrink-0 rounded-full" style={{ background: colorOf(id) }} aria-hidden />, count: all.filter((s) => s.studentId === id).length }))]}
            />
            <Slicer
              label={t('Trạng thái')}
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: t('Tất cả') },
                { value: 'done', label: t('Đã học'), count: all.filter((s) => s.status === 'done').length },
                { value: 'cancelled', label: t('Đã huỷ'), count: all.filter((s) => s.status === 'cancelled').length },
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
            plan={days && { days, busy: new Set(all.map((s) => s.date)), onAdd: (date, cancelled) => create(date, cancelled ? 'cancelled' : 'done') }}
            picked={picked}
            onPicked={pick}
            side={sidePane}
            sideDate={side === 'create' ? draft?.date : undefined}
            empty={<EmptyState title={t('Tháng này chưa có buổi học')} hint={t('Ghi buổi học sau mỗi buổi dạy để tính lương và báo phụ huynh.')} action={<Button onClick={() => create()}>{t('Ghi buổi học')}</Button>} />}
            editor={(s, keep) => <SessionEditor key={s.id} s={s} onSaved={(n, open) => saved(n, keep, open)} onDelete={() => setDel(s)} />}
          />
        )}
      </Async>
      {guard.dialog}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={t('Xoá buổi học?')}
        confirmLabel={t('Xoá')}
        message={t('Buổi học sẽ không còn được tính vào lương tháng này.')}
      />
    </Page>
  );
}
