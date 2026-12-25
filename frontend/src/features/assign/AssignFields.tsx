// Các ô dùng chung khi giao bài: chọn học sinh, loại bài, hạn nộp (có nút chọn nhanh), tuỳ chọn, lời nhắn.
import { useQuery } from '@tanstack/react-query';
import type { AssignmentKind } from '@toan12/shared';
import { api } from '../../lib/api';
import { fromLocalInput, toLocalInput } from '../../lib/format';
import { EmptyState, ErrorState, Field, InfoTip, LinkButton, ListSkeleton, Segmented, TextInput, cx } from '../../components/ui';

export interface AssignOptions {
  kind: AssignmentKind;
  /** Giá trị của ô datetime-local, '' = không hạn */
  due: string;
  allowPause: boolean;
  oralReview: boolean;
  note: string;
}
export const defaultAssignOptions = (kind: AssignmentKind = 'homework'): AssignOptions => ({ kind, due: '', allowPause: true, oralReview: false, note: '' });

/** 21:00 của ngày cách hôm nay `days` ngày */
function evening(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(21, 0, 0, 0);
  return toLocalInput(d.toISOString());
}
/** Nút chọn nhanh, đều là 21:00 của ngày đó */
const duePresets = () => {
  const toSunday = (7 - new Date().getDay()) % 7 || 7;
  return [
    { label: 'Không hạn', value: '' },
    { label: 'Ngày mai', value: evening(1) },
    { label: '3 ngày', value: evening(3) },
    { label: 'Chủ nhật', value: evening(toSunday) },
    { label: '1 tuần', value: evening(7) },
  ].filter((p, i, all) => all.findIndex((x) => x.value === p.value) === i);
};
export const dueError = (due: string): string | null => {
  const iso = fromLocalInput(due);
  return iso && Date.parse(iso) < Date.now() ? 'Hạn nộp đã qua, thầy/cô chọn thời điểm khác.' : null;
};

const PILL = 'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[13px] font-medium transition pointer-coarse:min-h-11 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary';
const pill = (on: boolean) => cx(PILL, on ? 'border-primary bg-primary-soft text-primary' : 'border-control bg-surface text-ink hover:border-primary');

export function DueField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-1.5">
      <Field label="Hạn nộp" error={dueError(value)}>
        <TextInput type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} invalid={!!dueError(value)} />
      </Field>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Chọn nhanh hạn nộp lúc 21:00">
        {duePresets().map((p) => (
          <button key={p.label} type="button" aria-pressed={value === p.value} title={p.value ? '21:00' : undefined} onClick={() => onChange(p.value)} className={cx(pill(value === p.value), '!px-1.5')}>
            {p.label}
          </button>
        ))}
      </div>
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
          label="Loại bài"
          value={value.kind}
          onChange={(v) => set('kind', v)}
          options={[
            { value: 'homework', label: 'Bài về nhà' },
            { value: 'classwork', label: 'Làm trên lớp' },
          ]}
        />
      </div>
      <DueField value={value.due} onChange={(v) => set('due', v)} />
      <div className="flex flex-wrap justify-between">
        <CheckRow checked={value.allowPause} onChange={(v) => set('allowPause', v)} label="Cho phép tạm dừng" hint="Khi tạm dừng, đề bị ẩn và đồng hồ dừng. Nên tắt với bài kiểm tra." />
        <CheckRow checked={value.oralReview} onChange={(v) => set('oralReview', v)} label="Hỏi lại một câu" hint="Đầu buổi sau, thầy/cô chọn một câu em đã làm đúng và nhờ em giải thích lại cách làm." />
      </div>
      <TextInput aria-label="Lời nhắn cho học sinh" placeholder="Lời nhắn cho học sinh" value={value.note} onChange={(e) => set('note', e.target.value)} maxLength={500} />
    </>
  );
}

export function StudentPicker({ picked, onChange, enabled = true }: { picked: ReadonlySet<string>; onChange: (v: Set<string>) => void; enabled?: boolean }) {
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students, enabled });
  const list = (students.data ?? []).filter((s) => s.active);
  const toggle = (id: string) => {
    const n = new Set(picked);
    if (!n.delete(id)) n.add(id);
    onChange(n);
  };
  const all = list.length > 0 && picked.size === list.length;
  return (
    <div role="group" aria-label="Học sinh">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium">Học sinh</span>
        {list.length > 1 && (
          <button type="button" className="min-h-6 rounded px-1 text-[13px] font-semibold text-primary hover:underline pointer-coarse:min-h-11" onClick={() => onChange(all ? new Set() : new Set(list.map((s) => s.id)))}>
            {all ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        )}
      </div>
      {students.isPending ? (
        <ListSkeleton rows={3} className="h-10" />
      ) : students.isError ? (
        <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState title="Chưa có học sinh" hint="Thêm học sinh trước khi giao bài." action={<LinkButton to="/t/students">Đến mục Học sinh</LinkButton>} />
      ) : (
        <>
          <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto p-0.5">
            {list.map((s) => (
              <li key={s.id}>
                <label className={pill(picked.has(s.id))} title={s.school ?? undefined}>
                  <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="size-4 accent-[var(--primary)]" />
                  {s.displayName}
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
