// Các ô dùng chung khi giao bài: chọn học sinh, loại bài, hạn nộp (có nút chọn nhanh), tuỳ chọn, lời nhắn.
import { useQuery } from '@tanstack/react-query';
import type { AssignmentKind } from '@toan12/shared';
import { api } from '../../lib/api';
import { fromLocalInput, toLocalInput } from '../../lib/format';
import { Button, EmptyState, ErrorState, Field, FilterChip, LinkButton, ListSkeleton, Segmented, TextArea, TextInput } from '../../components/ui';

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
const duePresets = () => {
  const toSunday = (7 - new Date().getDay()) % 7 || 7;
  return [
    { label: 'Không hạn', value: '' },
    { label: '21:00 ngày mai', value: evening(1) },
    { label: '21:00 sau 3 ngày', value: evening(3) },
    { label: '21:00 Chủ nhật', value: evening(toSunday) },
    { label: '21:00 sau 1 tuần', value: evening(7) },
  ].filter((p, i, all) => all.findIndex((x) => x.value === p.value) === i);
};
export const dueError = (due: string): string | null => {
  const iso = fromLocalInput(due);
  return iso && Date.parse(iso) < Date.now() ? 'Hạn nộp đã qua, thầy/cô chọn thời điểm khác.' : null;
};

export function DueField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2">
      <Field label="Hạn nộp" error={dueError(value)}>
        <TextInput type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} invalid={!!dueError(value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhanh hạn nộp">
        {duePresets().map((p) => (
          <FilterChip key={p.label} active={value === p.value} onClick={() => onChange(p.value)}>
            {p.label}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}

export function CheckRow({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
      <span>
        {label}
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function AssignFields({ value, onChange }: { value: AssignOptions; onChange: (v: AssignOptions) => void }) {
  const set = <K extends keyof AssignOptions>(k: K, v: AssignOptions[K]) => onChange({ ...value, [k]: v });
  return (
    <>
      <Field label="Loại bài" group>
        <Segmented
          label="Loại bài"
          value={value.kind}
          onChange={(v) => set('kind', v)}
          options={[
            { value: 'homework', label: 'Bài về nhà' },
            { value: 'classwork', label: 'Làm trên lớp' },
          ]}
        />
      </Field>
      <DueField value={value.due} onChange={(v) => set('due', v)} />
      <div>
        <CheckRow checked={value.allowPause} onChange={(v) => set('allowPause', v)} label="Cho phép tạm dừng khi làm bài" hint="Khi tạm dừng, đề bị ẩn và đồng hồ dừng. Nên tắt với bài kiểm tra." />
        <CheckRow checked={value.oralReview} onChange={(v) => set('oralReview', v)} label="Hỏi lại một câu đã làm đúng vào đầu buổi sau" />
      </div>
      <Field label="Ghi chú cho học sinh">
        <TextArea rows={2} value={value.note} onChange={(e) => set('note', e.target.value)} maxLength={500} />
      </Field>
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
    <Field label="Học sinh" group>
      {students.isPending ? (
        <ListSkeleton rows={3} className="h-10" />
      ) : students.isError ? (
        <ErrorState message={students.error.message} onRetry={() => void students.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState title="Chưa có học sinh" hint="Thêm học sinh trước khi giao bài." action={<LinkButton to="/t/students">Đến mục Học sinh</LinkButton>} />
      ) : (
        <>
          <ul className="grid max-h-56 gap-1 overflow-y-auto rounded-xl border border-control p-1.5">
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
          {list.length > 1 && (
            <Button variant="ghost" small className="mt-1" onClick={() => onChange(all ? new Set() : new Set(list.map((s) => s.id)))}>
              {all ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </Button>
          )}
        </>
      )}
    </Field>
  );
}
