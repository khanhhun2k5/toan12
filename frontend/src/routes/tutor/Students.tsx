// Quản lý học sinh và phụ huynh: thêm, sửa, khoá, đặt lại mật khẩu, liên kết phụ huynh với học sinh.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise, Copy, KeyReturn, MagnifyingGlass, PencilSimple, Plus } from '@phosphor-icons/react';
import { matchesSearch, searchNormalize, type ParentInfo, type StudentInfo } from '@toan12/shared';
import { api } from '../../lib/api';
import { useCopy } from '../../lib/hooks';
import { Async, Button, Card, Chip, EmptyState, Field, FormErrors, IconButton, ListSkeleton, PageHeader, Switch, Tabs, TextArea, TextInput } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';

/** Mật khẩu ngẫu nhiên dễ đọc (bỏ ký tự dễ nhầm như 0/O, 1/l) */
function randomPassword(len = 8): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const a = new Uint32Array(len);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => chars[n % chars.length]).join('');
}
/** "Họ Đệm Tên" -> "hodemten" (bỏ dấu, viết liền) */
const suggestUsername = (name: string) => searchNormalize(name).replace(/\s+/g, '').slice(0, 32);

type Tab = 'student' | 'parent';
type Person = StudentInfo | ParentInfo;

export function Students() {
  const [tab, setTab] = useState<Tab>('student');
  const [text, setText] = useState('');
  const [dialog, setDialog] = useState<{ mode: 'add' | 'edit'; person?: Person } | null>(null);
  const [reset, setReset] = useState<Person | null>(null);
  const q = useQuery({ queryKey: ['users'], queryFn: () => api.users.list() });

  const parents = q.data?.parents ?? [];
  const students = q.data?.students ?? [];
  const list = (tab === 'student' ? students : parents).filter((p) => matchesSearch(p.displayName + ' ' + p.username, text));
  const nameOf = (id: string) => [...students, ...parents].find((x) => x.id === id)?.displayName ?? '';

  return (
    <div>
      <PageHeader
        title="Học sinh và phụ huynh"
        actions={
          <Button onClick={() => setDialog({ mode: 'add' })}>
            <Plus size={20} aria-hidden /> Thêm {tab === 'student' ? 'học sinh' : 'phụ huynh'}
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'student', label: `Học sinh (${students.length})` },
          { value: 'parent', label: `Phụ huynh (${parents.length})` },
        ]}
      />
      <div className="relative mb-4">
        <MagnifyingGlass size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <TextInput type="search" aria-label="Tìm theo tên" placeholder="Tìm theo tên hoặc tên đăng nhập" value={text} onChange={(e) => setText(e.target.value)} className="!pl-11" />
      </div>
      <Async
        q={q}
        skeleton={<ListSkeleton rows={4} className="h-20" />}
        isEmpty={() => list.length === 0}
        empty={
          <EmptyState
            title={text ? 'Không có ai khớp từ khoá' : tab === 'student' ? 'Chưa có học sinh nào' : 'Chưa có phụ huynh nào'}
            hint={text ? 'Thử từ khoá khác.' : 'Tạo tài khoản để họ đăng nhập và theo dõi việc học.'}
            action={!text ? <Button onClick={() => setDialog({ mode: 'add' })}>Thêm {tab === 'student' ? 'học sinh' : 'phụ huynh'}</Button> : undefined}
          />
        }
      >
        {() => (
          <ul className="grid gap-3">
            {list.map((p) => (
              <li key={p.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.role === 'student' ? (
                        <Link to={`/t/students/${p.id}`} className="text-lg font-semibold hover:text-primary hover:underline">
                          {p.displayName}
                        </Link>
                      ) : (
                        <span className="text-lg font-semibold">{p.displayName}</span>
                      )}
                      {!p.active && <Chip tone="bad">Đã khoá</Chip>}
                    </div>
                    <p className="text-sm text-muted">
                      {p.username}
                      {p.role === 'student' && p.school ? `, ${p.school}` : ''}
                      {p.role === 'parent' && p.phone ? `, ${p.phone}` : ''}
                    </p>
                    {p.role === 'student' && p.parentIds.length > 0 && <p className="text-sm text-muted">Phụ huynh: {p.parentIds.map(nameOf).filter(Boolean).join(', ')}</p>}
                    {p.role === 'parent' && p.childIds.length > 0 && <p className="text-sm text-muted">Con: {p.childIds.map(nameOf).filter(Boolean).join(', ')}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <IconButton label="Sửa thông tin" onClick={() => setDialog({ mode: 'edit', person: p })}>
                      <PencilSimple size={20} aria-hidden />
                    </IconButton>
                    <IconButton label="Đặt lại mật khẩu" onClick={() => setReset(p)}>
                      <KeyReturn size={20} aria-hidden />
                    </IconButton>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Async>
      <PersonDialog state={dialog} role={tab} students={students} parents={parents} onClose={() => setDialog(null)} />
      <ResetDialog person={reset} onClose={() => setReset(null)} />
    </div>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { copied, copy } = useCopy();
  return (
    <Field label="Mật khẩu" hint={copied ? 'Đã sao chép mật khẩu.' : 'Ít nhất 6 ký tự. Hãy gửi mật khẩu này cho người dùng.'}>
      <div className="flex gap-2">
        <TextInput value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" autoComplete="off" spellCheck={false} />
        <IconButton label="Tạo mật khẩu ngẫu nhiên" className="shrink-0 border border-line" onClick={() => onChange(randomPassword())}>
          <ArrowsClockwise size={20} aria-hidden />
        </IconButton>
        <IconButton label="Sao chép mật khẩu" className="shrink-0 border border-line" onClick={() => void copy(value)}>
          <Copy size={20} aria-hidden />
        </IconButton>
      </div>
    </Field>
  );
}

function PersonDialog({ state, role, students, parents, onClose }: { state: { mode: 'add' | 'edit'; person?: Person } | null; role: Tab; students: StudentInfo[]; parents: ParentInfo[]; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const edit = state?.mode === 'edit' ? state.person : undefined;
  const r: Tab = edit ? edit.role as Tab : role;
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [userTouched, setUserTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [school, setSchool] = useState('');
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);
  const [links, setLinks] = useState<Set<string>>(new Set()); // parent: childIds; student: parentIds

  useEffect(() => {
    if (!state) return;
    setDisplayName(edit?.displayName ?? '');
    setUsername(edit?.username ?? '');
    setUserTouched(!!edit);
    setPassword(edit ? '' : randomPassword());
    setSchool(edit?.role === 'student' ? edit.school ?? '' : '');
    setNote(edit?.role === 'student' ? edit.note ?? '' : '');
    setPhone(edit?.role === 'parent' ? edit.phone ?? '' : '');
    setActive(edit?.active ?? true);
    setLinks(new Set(edit ? (edit.role === 'parent' ? edit.childIds : edit.parentIds) : []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const save = useMutation({
    mutationFn: async () => {
      if (!edit) {
        await api.users.create({
          role: r,
          username: username.trim(),
          password,
          displayName: displayName.trim(),
          ...(r === 'student' ? { school: school.trim(), note: note.trim() } : { phone: phone.trim(), childIds: [...links] }),
        });
        return;
      }
      await api.users.update(edit.id, {
        displayName: displayName.trim(),
        active,
        ...(r === 'student' ? { school: school.trim(), note: note.trim() } : { phone: phone.trim(), childIds: [...links] }),
      });
      // Học sinh: cập nhật liên kết bằng cách sửa childIds của các phụ huynh bị thay đổi
      if (edit.role === 'student') {
        const before = new Set(edit.parentIds);
        for (const p of parents) {
          const had = before.has(p.id);
          const want = links.has(p.id);
          if (had === want) continue;
          const kids = new Set(p.childIds);
          if (want) kids.add(edit.id);
          else kids.delete(edit.id);
          await api.users.update(p.id, { childIds: [...kids] });
        }
      }
    },
    onSuccess: () => {
      toast.success(edit ? 'Đã cập nhật.' : 'Đã tạo tài khoản. Nhớ gửi mật khẩu cho người dùng.');
      void qc.invalidateQueries({ queryKey: ['users'] });
      void qc.invalidateQueries({ queryKey: ['students'] });
      onClose();
    },
  });

  const toggle = (id: string) =>
    setLinks((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const options: Person[] = r === 'parent' ? students : parents;

  return (
    <Dialog
      open={!!state}
      onClose={onClose}
      title={edit ? 'Sửa thông tin' : r === 'student' ? 'Thêm học sinh' : 'Thêm phụ huynh'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!displayName.trim() || (!edit && (!username || password.length < 6))}>
            {edit ? 'Lưu' : 'Tạo tài khoản'}
          </Button>
        </>
      }
    >
      <Field label="Tên hiển thị">
        <TextInput
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (!userTouched) setUsername(suggestUsername(e.target.value));
          }}
          autoFocus
        />
      </Field>
      <Field label="Tên đăng nhập" hint={edit ? 'Không đổi được tên đăng nhập.' : '3 đến 32 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới, gạch ngang.'}>
        <TextInput
          value={username}
          disabled={!!edit}
          onChange={(e) => {
            setUsername(e.target.value.toLowerCase());
            setUserTouched(true);
          }}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Field>
      {!edit && <PasswordField value={password} onChange={setPassword} />}
      {r === 'student' ? (
        <>
          <Field label="Trường">
            <TextInput value={school} onChange={(e) => setSchool(e.target.value)} />
          </Field>
          <Field label="Ghi chú">
            <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </>
      ) : (
        <Field label="Số điện thoại">
          <TextInput type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      )}
      {options.length > 0 && (
        <Field label={r === 'parent' ? 'Con (học sinh liên kết)' : 'Phụ huynh liên kết'} group>
          <ul className="grid max-h-44 gap-1 overflow-y-auto rounded-xl border border-line p-1.5">
            {options.map((o) => (
              <li key={o.id}>
                <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 hover:bg-primary-soft">
                  <input type="checkbox" checked={links.has(o.id)} onChange={() => toggle(o.id)} className="size-5 accent-[var(--primary)]" />
                  {o.displayName}
                </label>
              </li>
            ))}
          </ul>
        </Field>
      )}
      {edit && (
        <div className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5">
          <div>
            <p className="font-medium">Cho phép đăng nhập</p>
            <p className="text-sm text-muted">Tắt để khoá tài khoản, lịch sử học vẫn được giữ.</p>
          </div>
          <Switch checked={active} onChange={setActive} label="Cho phép đăng nhập" />
        </div>
      )}
      <FormErrors error={save.error} />
    </Dialog>
  );
}

function ResetDialog({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  useEffect(() => {
    if (person) setPassword(randomPassword());
  }, [person]);
  const save = useMutation({
    mutationFn: () => api.users.resetPassword(person!.id, password),
    onSuccess: () => {
      toast.success('Đã đặt lại mật khẩu. Nhớ gửi mật khẩu mới cho người dùng.');
      onClose();
    },
  });
  const ready = useMemo(() => password.length >= 6, [password]);
  return (
    <Dialog
      open={!!person}
      onClose={onClose}
      title={`Đặt lại mật khẩu: ${person?.displayName ?? ''}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!ready}>
            Đặt lại mật khẩu
          </Button>
        </>
      }
    >
      <p className="text-muted">Người dùng sẽ bị đăng xuất khỏi các thiết bị cũ và dùng mật khẩu mới để đăng nhập.</p>
      <PasswordField value={password} onChange={setPassword} />
      <FormErrors error={save.error} />
    </Dialog>
  );
}
