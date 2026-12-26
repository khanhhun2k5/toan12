// Các ô dùng chung khi giao bài: chọn học sinh, loại bài, hạn nộp (có nút chọn nhanh), tuỳ chọn, lời nhắn.
import { useQuery } from '@tanstack/react-query';
import { addDays, nearestTeachingDate, teachingOn, vnDate, weekdayOf, type Assignment, type AssignmentKind, type TeachingDay, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDate, fmtDayLong, fmtScore, fmtYmd, fromLocalInput, leftText } from '../../lib/format';
import { CalendarBlank, WarningCircle } from '../../components/icons';
import { useSettings } from '../schedule';
import { EmptyState, ErrorState, Field, InfoTip, LinkButton, ListSkeleton, Segmented, TextInput, cx } from '../../components/ui';
import { DatePicker } from '../../components/DatePicker';

export interface AssignOptions {
  kind: AssignmentKind;
  /** YYYY-MM-DDTHH:MM theo giờ Việt Nam, '' = không hạn */
  due: string;
  allowPause: boolean;
  oralReview: boolean;
  note: string;
}
export const defaultAssignOptions = (kind: AssignmentKind = 'homework'): AssignOptions => ({ kind, due: '', allowPause: true, oralReview: false, note: '' });

/** 21:00 của ngày cách hôm nay `days` ngày */
function evening(days: number): string {
  return `${addDays(vnDate(), days)}T21:00`;
}
/** Nút chọn nhanh: 21:00 của ngày đó. Buổi tới là giờ vào học theo lịch cố định; lịch chưa đặt giờ thì lấy 21:00 tối hôm trước. */
const duePresets = (days: TeachingDay[]) => {
  const next = nearestTeachingDate(days, addDays(vnDate(), 1));
  const time = next && teachingOn(days, next)?.time;
  const toSunday = 7 - weekdayOf(vnDate()) || 7;
  return [
    { label: t('Không hạn'), value: '' },
    ...(next && time ? [{ label: t('Buổi tới'), value: `${next}T${time}` }] : []),
    ...(next && !time ? [{ label: t('Trước buổi tới'), value: `${addDays(next, -1)}T21:00` }] : []),
    { label: t('Ngày mai'), value: evening(1) },
    { label: t('3 ngày'), value: evening(3) },
    { label: t('Chủ nhật'), value: evening(toSunday) },
    { label: t('1 tuần'), value: evening(7) },
  ].filter((p, i, all) => !dueError(p.value) && all.findIndex((x) => x.value === p.value) === i);
};
export const dueError = (due: string): string | null => {
  const iso = fromLocalInput(due);
  return iso && Date.parse(iso) < Date.now() ? t('Hạn nộp đã qua, gia sư chọn thời điểm khác.') : null;
};

export const assignedText = (n: number, due: string) => t('Đã giao bài cho {0} học sinh, {1}.', n, due ? t('hạn {0} {1}', fmtYmd(due.slice(0, 10)), due.slice(11)) : t('không đặt hạn'));

/** Hạn học sinh sẽ thấy, viết đủ thứ, ngày, giờ để gia sư kiểm lại trước khi giao */
function DueSummary({ due }: { due: string }) {
  const iso = fromLocalInput(due);
  if (iso && dueError(due)) return null;
  const I = iso ? CalendarBlank : WarningCircle;
  return (
    <p role="status" className={cx('flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm', iso ? 'bg-primary-soft' : 'bg-warn-soft text-warn')}>
      <I size={18} className={cx('shrink-0', iso && 'text-primary')} aria-hidden />
      {iso ? (
        <span>
          {t('Hạn nộp: ')}<b className="tnum">{fmtDayLong(due.slice(0, 10))} {due.slice(11)}</b>, {leftText(iso)}
        </span>
      ) : (
        t('Chưa đặt hạn, học sinh sẽ thấy "Không có hạn"')
      )}
    </p>
  );
}

const PILL = 'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[13px] font-medium transition pointer-coarse:min-h-11 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary';
const pill = (on: boolean) => cx(PILL, on ? 'border-primary bg-primary-soft text-primary' : 'border-control bg-surface text-ink hover:border-primary');

export function DueField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const days = useSettings().data?.teachingDays ?? [];
  return (
    <div className="grid gap-1.5">
      <Field label={t('Hạn nộp')} error={dueError(value)} group>
        <DatePicker label={t('Hạn nộp')} withTime value={value} onChange={onChange} invalid={!!dueError(value)} />
      </Field>
      <div className="flex flex-wrap gap-1" role="group" aria-label={t('Chọn nhanh hạn nộp')}>
        {duePresets(days).map((p) => (
          <button key={p.label} type="button" aria-pressed={value === p.value} title={p.value ? `${fmtYmd(p.value.slice(0, 10))} ${p.value.slice(11)}` : undefined} onClick={() => onChange(p.value)} className={cx(pill(value === p.value), '!px-1.5')}>
            {p.label}
          </button>
        ))}
      </div>
      <DueSummary due={value} />
    </div>
  );
}

export function CheckRow({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm pointer-coarse:min-h-11">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-[var(--primary)]" />
        {label}
      </label>
      {hint && <InfoTip text={hint} />}
    </div>
  );
}

export function AssignFields({ value, onChange }: { value: AssignOptions; onChange: (v: AssignOptions) => void }) {
  const set = <K extends keyof AssignOptions>(k: K, v: AssignOptions[K]) => onChange({ ...value, [k]: v });
  return (
    <>
      <div>
        <Segmented
          small
          label={t('Loại bài')}
          value={value.kind}
          onChange={(v) => set('kind', v)}
          options={[
            { value: 'homework', label: t('Bài về nhà') },
            { value: 'classwork', label: t('Làm trên lớp') },
          ]}
        />
      </div>
      <DueField value={value.due} onChange={(v) => set('due', v)} />
      <div className="flex flex-wrap justify-between">
        <CheckRow checked={value.allowPause} onChange={(v) => set('allowPause', v)} label={t('Cho phép tạm dừng')} hint={t('Khi tạm dừng, đề bị ẩn và đồng hồ dừng. Nên tắt với bài kiểm tra.')} />
        <CheckRow checked={value.oralReview} onChange={(v) => set('oralReview', v)} label={t('Hỏi lại một câu')} hint={t('Đầu buổi sau, gia sư chọn một câu em đã làm đúng và nhờ em giải thích lại cách làm.')} />
      </div>
      <TextInput aria-label={t('Lời nhắn cho học sinh')} placeholder={t('Lời nhắn cho học sinh')} value={value.note} onChange={(e) => set('note', e.target.value)} maxLength={500} />
    </>
  );
}

export function StudentPicker({ picked, onChange, enabled = true, given }: { /** Các lần đã giao chính đề này, để không giao trùng */ given?: Assignment[]; picked: ReadonlySet<string>; onChange: (v: Set<string>) => void; enabled?: boolean }) {
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students, enabled });
  const list = (students.data ?? []).filter((s) => s.active);
  const toggle = (id: string) => {
    const n = new Set(picked);
    if (!n.delete(id)) n.add(id);
    onChange(n);
  };
  // Mỗi em một dòng, lấy lần giao mới nhất (máy chủ trả mới nhất trước)
  const twice = list.filter((s) => picked.has(s.id)).flatMap((s) => given?.find((a) => a.studentId === s.id) ?? []);
  const all = list.length > 0 && picked.size === list.length;
  return (
    <div role="group" aria-label={t('Học sinh')}>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium">{t('Học sinh')}</span>
        {list.length > 1 && (
          <button type="button" className="min-h-6 rounded px-1 text-[13px] font-semibold text-primary hover:underline pointer-coarse:min-h-11" onClick={() => onChange(all ? new Set() : new Set(list.map((s) => s.id)))}>
            {all ? t('Bỏ chọn tất cả') : t('Chọn tất cả')}
          </button>
        )}
      </div>
      {students.isPending ? (
        <ListSkeleton rows={3} className="h-10" />
      ) : students.isError ? (
        <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState title={t('Chưa có học sinh')} hint={t('Thêm học sinh trước khi giao bài.')} action={<LinkButton to="/t/students">{t('Đến mục Học sinh')}</LinkButton>} />
      ) : (
        <>
          <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto p-0.5">
            {list.map((s) => (
              <li key={s.id}>
                <label className={pill(picked.has(s.id))} title={s.school ?? undefined}>
                  <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="size-4 accent-[var(--primary)]" />
                  {s.displayName}
                  {given?.some((a) => a.studentId === s.id) && <span className="text-xs text-warn">{t('đã giao')}</span>}
                </label>
              </li>
            ))}
          </ul>
          {twice.length > 0 && (
            <p role="status" className="mt-1.5 flex gap-2 rounded-lg bg-warn-soft px-2.5 py-1.5 text-sm text-warn">
              <WarningCircle size={18} className="mt-px shrink-0" aria-hidden />
              <span>
                {twice.map((a) => (
                  <span key={a.id} className="block">
                    {a.score10 !== null ? t('{0} đã làm đề này, {1} điểm.', a.studentName, fmtScore(a.score10)) : t('{0} đã được giao đề này ngày {1}, chưa nộp.', a.studentName, fmtDate(a.assignedAt))}
                  </span>
                ))}
                {t('Giao nữa thì các em có thêm một bài mới.')}
              </span>
            </p>
          )}
        </>
      )}
    </div>
  );
}
