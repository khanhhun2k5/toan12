// Quản lý học sinh và phụ huynh: thêm, sửa, khoá, xoá, đặt lại mật khẩu, liên kết phụ huynh với học sinh.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise, Copy, PencilSimple, Plus, UsersThree, Key, ChartLineUp, Trash } from '../../components/icons';
import { matchesSearch, searchNormalize, type ParentInfo, type StudentInfo, t, tMany } from '@toan12/shared';
import { firstName, fmtPct, fmtScore } from '../../lib/format';
import { api } from '../../lib/api';
import { useCopy, useNoScroll, useParamState } from '../../lib/hooks';
import { Async, Button, Card, Chip, EmptyState, Field, FormErrors, IconButton, LinkButton, ListSkeleton, Switch, TextArea, TextInput } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { Fit, Page, PanelField, Slicer } from '../../components/layout';
import { Sparkline } from '../../components/charts/Sparkline';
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
  const [view, setTab] = useParamState('xem', 'student');
  const tab: Tab = view === 'parent' ? 'parent' : 'student';
  const [text, setText] = useState('');
  const [state, setState] = useState<'' | 'on' | 'off'>('');
  const fit = useNoScroll();
  const [dialog, setDialog] = useState<{ mode: 'add' | 'edit'; person?: Person } | null>(null);
  const [reset, setReset] = useState<Person | null>(null);
  const [removing, setRemoving] = useState<Person | null>(null);
  const q = useQuery({ queryKey: ['users'], queryFn: () => api.users.list() });

  const parents = q.data?.parents ?? [];
  const students = q.data?.students ?? [];
  const overview = useQuery({ queryKey: ['overview'], queryFn: api.stats.overview });
  const rowOf = new Map(overview.data?.classRows.map((r) => [r.studentId, r]));
  const group: Person[] = tab === 'student' ? students : parents;
  const list = group.filter((p) => matchesSearch(p.displayName + ' ' + p.username, text) && (!state || p.active === (state === 'on')));
  const actions = (p: Person) => (
    <div className="flex items-center justify-end gap-0.5">
      {p.role === 'student' && (
        <LinkButton small className="phone:!px-0 phone:w-11 phone:border-transparent phone:text-primary fit:!min-h-8" to={`/t/students/${p.id}`} aria-label={t('Kết quả học tập của {0}', p.displayName)}>
          <ChartLineUp size={16} aria-hidden /> <span className="hidden fit:inline">{t('Kết quả')}</span>
        </LinkButton>
      )}
      <IconButton label={t('Sửa thông tin {0}', p.displayName)} className="!size-9 pointer-coarse:!size-11" onClick={() => setDialog({ mode: 'edit', person: p })}>
        <PencilSimple size={18} aria-hidden />
      </IconButton>
      <IconButton label={t('Đặt lại mật khẩu {0}', p.displayName)} className="!size-9 pointer-coarse:!size-11" onClick={() => setReset(p)}>
        <Key size={18} aria-hidden />
      </IconButton>
      {/* Điện thoại hẹp: nút xoá nằm trong hộp Sửa thông tin */}
      {fit && (
        <IconButton label={t('Xoá {0}', p.displayName)} className="!size-9 pointer-coarse:!size-11 hover:!bg-bad-soft hover:text-bad" onClick={() => setRemoving(p)}>
          <Trash size={18} aria-hidden />
        </IconButton>
      )}
    </div>
  );
  const avatar = (p: Person) => (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary" aria-hidden>
      {firstName(p.displayName).charAt(0).toUpperCase()}
    </span>
  );
  const links = (p: Person) => (p.role === 'student' ? p.parentIds : (p as ParentInfo).childIds).map(nameOf).filter(Boolean).join(', ');
  const nameOf = (id: string) => [...students, ...parents].find((x) => x.id === id)?.displayName ?? '';

  return (
    <Page
      icon={UsersThree}
      title={fit ? t('Học sinh và phụ huynh') : tab === 'student' ? tMany('Học sinh') : tMany('Phụ huynh')}
      actions={
        <Button small onClick={() => setDialog({ mode: 'add' })}>
          <Plus size={18} aria-hidden />{t(' Thêm {0}', tab === 'student' ? t('học sinh') : t('phụ huynh'))}
        </Button>
      }
      panel={{
        active: Number(!!text) + Number(!!state),
        onClear: () => {
          setText('');
          setState('');
        },
        children: (
          <>
            <Slicer
              label={t('Tài khoản')}
              value={tab}
              onChange={setTab}
              options={[
                { value: 'student', label: tMany('Học sinh'), count: students.length },
                { value: 'parent', label: tMany('Phụ huynh'), count: parents.length },
              ]}
            />
            <PanelField label={t('Tìm theo tên')}>
              <TextInput type="search" placeholder={t('Tên hoặc tên đăng nhập')} value={text} onChange={(e) => setText(e.target.value)} />
            </PanelField>
            <Slicer
              label={t('Đăng nhập')}
              value={state}
              onChange={setState}
              options={[
                { value: '', label: t('Tất cả'), count: group.length },
                { value: 'on', label: t('Đang dùng'), count: group.filter((p) => p.active).length },
                { value: 'off', label: t('Đã khoá'), count: group.filter((p) => !p.active).length },
              ]}
            />
          </>
        ),
      }}
    >
      <Async
        q={q}
        skeleton={<ListSkeleton rows={5} className="h-12" />}
        isEmpty={() => list.length === 0}
        empty={
          <EmptyState
            title={group.length ? t('Không có ai khớp bộ lọc') : tab === 'student' ? t('Chưa có học sinh nào') : t('Chưa có phụ huynh nào')}
            hint={group.length ? t('Thử từ khoá khác hoặc bỏ bớt bộ lọc.') : t('Tạo tài khoản để họ đăng nhập và theo dõi việc học.')}
            action={!group.length ? <Button onClick={() => setDialog({ mode: 'add' })}>{t('Thêm {0}', tab === 'student' ? t('học sinh') : t('phụ huynh'))}</Button> : undefined}
          />
        }
      >
        {() => (
          <Card raised={false} className="flex min-w-0 flex-col !border-0 !bg-transparent !p-0 fit:min-h-0 fit:flex-1 fit:!border fit:!bg-surface fit:!px-3 fit:!py-1.5">
            <Fit items={list} row={54} head={34} mobile={8} resetKey={tab + text + state} unit={t('người')}>
              {(slice) =>
                !fit ? (
                  <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
                    {slice.map((p) => (
                      <li key={p.id}>
                        <Card raised={false} className="flex items-center gap-1 !py-1.5 !pl-3 !pr-1.5">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            {avatar(p)}
                            <div className="min-w-0 flex-1">
                              <Name p={p} />
                              {links(p) && (
                                <p className="truncate text-xs text-muted">
                                  {p.role === 'student' ? t('Phụ huynh') : t('Con')}: {links(p)}
                                </p>
                              )}
                            </div>
                          </div>
                          {actions(p)}
                        </Card>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="text-xs text-muted">
                      <tr className="h-[34px]">
                        <th className="w-[26%] font-medium">{t('Họ tên')}</th>
                        <th className="font-medium">{tab === 'student' ? t('Phụ huynh') : t('Con')}</th>
                        {tab === 'student' ? (
                          <>
                            <th className="w-36 font-medium">{t('3 bài gần nhất')}</th>
                            <th className="w-[20%] font-medium">{t('Chủ đề yếu nhất')}</th>
                          </>
                        ) : (
                          <th className="w-40 font-medium">{t('Số điện thoại')}</th>
                        )}
                        <th className={tab === 'student' ? 'w-60' : 'w-32'}>
                          <span className="sr-only">{t('Thao tác')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.map((p) => {
                        const r = rowOf.get(p.id);
                        const last = r?.scores.slice(-3) ?? [];
                        return (
                          <tr key={p.id} className="h-[54px] border-t border-line">
                            <td className="pr-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {avatar(p)}
                                <Name p={p} />
                              </div>
                            </td>
                            <td className="truncate pr-3" title={links(p)}>
                              {links(p) || <span className="text-muted">{t('Chưa liên kết')}</span>}
                            </td>
                            {p.role === 'student' ? (
                              <>
                                <td>
                                  {last.length > 0 ? (
                                    <div className="flex items-center gap-2">
                                      <span className="w-8 text-lg font-bold tnum">{fmtScore(last.reduce((s, x) => s + x, 0) / last.length, 1)}</span>
                                      <Sparkline values={r!.scores} width={84} height={28} label={t('Điểm {0} bài gần nhất của {1}', r!.scores.length, p.displayName)} />
                                    </div>
                                  ) : (
                                    <span className="text-muted">{t('Chưa có bài')}</span>
                                  )}
                                </td>
                                <td className="truncate pr-3" title={r?.weakTopic ? t(r.weakTopic.topic) : undefined}>
                                  {r?.weakTopic ? (
                                    <>
                                      {t(r.weakTopic.topic)} <span className="text-xs text-muted">{fmtPct(r.weakTopic.ratio)}</span>
                                    </>
                                  ) : (
                                    <span className="text-muted">{t('Chưa có')}</span>
                                  )}
                                </td>
                              </>
                            ) : (
                              <td className="tnum">{(p as ParentInfo).phone || <span className="text-muted">{t('Chưa có')}</span>}</td>
                            )}
                            <td>{actions(p)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )
              }
            </Fit>
          </Card>
        )}
      </Async>
      <PersonDialog state={dialog} role={tab} students={students} parents={parents} onClose={() => setDialog(null)} onRemove={(p) => {
        setDialog(null);
        setRemoving(p);
      }} />
      <ResetDialog person={reset} onClose={() => setReset(null)} />
      <RemoveDialog person={removing} onClose={() => setRemoving(null)} />
    </Page>
  );
}

function Name({ p }: { p: Person }) {
  return (
    <div className="min-w-0 leading-tight">
      <div className="flex min-w-0 items-center gap-2">
        {p.role === 'student' ? (
          <Link to={`/t/students/${p.id}`} title={p.displayName} className="truncate text-[15px] font-semibold hover:text-primary hover:underline phone:-my-3 phone:py-3">
            {p.displayName}
          </Link>
        ) : (
          <span className="truncate text-[15px] font-semibold">{p.displayName}</span>
        )}
        {!p.active && <Chip tone="bad">{t('Đã khoá')}</Chip>}
      </div>
      <p className="truncate text-xs text-muted">
        {p.username}
        {p.role === 'student' && p.school ? `, ${p.school}` : ''}
      </p>
    </div>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { copied, copy } = useCopy();
  return (
    <Field label={t('Mật khẩu')} hint={copied ? t('Đã sao chép mật khẩu.') : t('Ít nhất 6 ký tự. Hãy gửi mật khẩu này cho người dùng.')}>
      <div className="flex gap-2">
        <TextInput value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" autoComplete="off" spellCheck={false} />
        <IconButton label={t('Tạo mật khẩu ngẫu nhiên')} className="shrink-0 border border-line" onClick={() => onChange(randomPassword())}>
          <ArrowsClockwise size={20} aria-hidden />
        </IconButton>
        <IconButton label={t('Sao chép mật khẩu')} className="shrink-0 border border-line" onClick={() => void copy(value)}>
          <Copy size={20} aria-hidden />
        </IconButton>
      </div>
    </Field>
  );
}

function PersonDialog({ state, role, students, parents, onClose, onRemove }: { state: { mode: 'add' | 'edit'; person?: Person } | null; role: Tab; students: StudentInfo[]; parents: ParentInfo[]; onClose: () => void; onRemove: (p: Person) => void }) {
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
      toast.success(edit ? t('Đã cập nhật.') : t('Đã tạo tài khoản. Nhớ gửi mật khẩu cho người dùng.'));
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
      title={edit ? t('Sửa thông tin') : r === 'student' ? t('Thêm học sinh') : t('Thêm phụ huynh')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!displayName.trim() || (!edit && (!username || password.length < 6))}>
            {edit ? t('Lưu') : t('Tạo tài khoản')}
          </Button>
        </>
      }
    >
      <Field label={t('Tên hiển thị')}>
        <TextInput
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (!userTouched) setUsername(suggestUsername(e.target.value));
          }}
          autoFocus
        />
      </Field>
      <Field label={t('Tên đăng nhập')} hint={edit ? t('Không đổi được tên đăng nhập.') : t('3 đến 32 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới, gạch ngang.')}>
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
          <Field label={t('Trường')}>
            <TextInput value={school} onChange={(e) => setSchool(e.target.value)} />
          </Field>
          <Field label={t('Ghi chú')}>
            <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </>
      ) : (
        <Field label={t('Số điện thoại')}>
          <TextInput type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      )}
      {options.length > 0 && (
        <Field label={r === 'parent' ? t('Con (học sinh liên kết)') : t('Phụ huynh liên kết')} group>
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
            <p className="font-medium">{t('Cho phép đăng nhập')}</p>
            <p className="text-sm text-muted">{t('Tắt để khoá tài khoản, lịch sử học vẫn được giữ.')}</p>
          </div>
          <Switch checked={active} onChange={setActive} label={t('Cho phép đăng nhập')} />
        </div>
      )}
      {edit && (
        <Button variant="ghost" className="justify-self-start text-bad!" onClick={() => onRemove(edit)}>
          <Trash size={18} aria-hidden />{t(' Xoá {0}', edit.role === 'student' ? t('học sinh') : t('phụ huynh'))}
        </Button>
      )}
      <FormErrors error={save.error} />
    </Dialog>
  );
}

/** Xoá hẳn. Học sinh đã có dữ liệu thì phải gõ lại tên, vì không hoàn tác được. */
function RemoveDialog({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [typed, setTyped] = useState('');
  useEffect(() => setTyped(''), [person]);
  const student = person?.role === 'student';
  const usage = useQuery({ queryKey: ['user-usage', person?.id], queryFn: () => api.users.usage(person!.id), enabled: student, staleTime: 0, gcTime: 0 });
  const u = usage.data?.usage;
  const lost = u ? ([[u.assignments, t('bài đã giao')], [u.submitted, t('bài đã nộp')], [u.sessions, t('buổi học')], [u.praises, t('lời khen')]] as const).filter(([n]) => n > 0) : [];
  const done = (msg: string) => {
    toast.success(msg);
    // Xoá học sinh làm đổi cả tổng quan, bài tập, buổi học, lương
    void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'user-usage' });
    onClose();
  };
  const remove = useMutation({ mutationFn: (p: Person) => api.users.remove(p.id), onSuccess: (_, p) => done(t('Đã xoá {0}.', p.displayName)) });
  const lock = useMutation({ mutationFn: (p: Person) => api.users.update(p.id, { active: false }), onSuccess: (_, p) => done(t('Đã khoá {0}. Dữ liệu vẫn được giữ.', p.displayName)) });
  useEffect(() => {
    remove.reset();
    lock.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person]);
  const same = (s: string) => searchNormalize(s).trim();
  const ready = !student || (!!u && (lost.length === 0 || same(typed) === same(person!.displayName)));
  const busy = remove.isPending || lock.isPending;
  return (
    <Dialog
      open={!!person}
      onClose={onClose}
      title={t('Xoá {0}: {1}', student ? t('học sinh') : t('phụ huynh'), person?.displayName ?? '')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button variant="danger" onClick={() => remove.mutate(person!)} loading={remove.isPending} disabled={!ready || busy}>
            {t('Xoá hẳn')}
          </Button>
        </>
      }
    >
      {student ? (
        <>
          {usage.isPending && <ListSkeleton rows={1} className="h-16" />}
          {u && (
            <div className="grid gap-2">
              <p>{lost.length ? t('Sẽ mất hẳn, không hoàn tác được:') : t('Học sinh này chưa có bài tập hay buổi học nào. Xoá rồi không hoàn tác được.')}</p>
              {lost.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {lost.map(([n, label]) => (
                    <li key={label}>
                      <Chip tone="bad">
                        {n} {label}
                      </Chip>
                    </li>
                  ))}
                </ul>
              )}
              {u.sessions > 0 && <p className="text-sm text-muted">{t('Học phí của em cũng bị trừ khỏi thu nhập các tháng trước.')}</p>}
            </div>
          )}
          {lost.length > 0 && person?.active && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
              <p className="min-w-0 flex-1 text-sm">{t('Em chỉ ngừng học? Khoá tài khoản để giữ lại toàn bộ dữ liệu.')}</p>
              <Button small variant="secondary" onClick={() => lock.mutate(person)} loading={lock.isPending} disabled={busy}>
                {t('Khoá tài khoản')}
              </Button>
            </div>
          )}
          {lost.length > 0 && (
            <Field label={t('Gõ "{0}" để xác nhận xoá', person?.displayName)}>
              <TextInput value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
            </Field>
          )}
        </>
      ) : (
        <p>{t('Phụ huynh sẽ không đăng nhập được nữa. Dữ liệu học tập của con vẫn được giữ. Không hoàn tác được.')}</p>
      )}
      <FormErrors error={usage.error ?? remove.error ?? lock.error} />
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
      toast.success(t('Đã đặt lại mật khẩu. Nhớ gửi mật khẩu mới cho người dùng.'));
      onClose();
    },
  });
  const ready = useMemo(() => password.length >= 6, [password]);
  return (
    <Dialog
      open={!!person}
      onClose={onClose}
      title={t('Đặt lại mật khẩu: {0}', person?.displayName ?? '')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!ready}>
            {t('Đặt lại mật khẩu')}
          </Button>
        </>
      }
    >
      <p className="text-muted">{t('Người dùng sẽ bị đăng xuất khỏi các thiết bị cũ và dùng mật khẩu mới để đăng nhập.')}</p>
      <PasswordField value={password} onChange={setPassword} />
      <FormErrors error={save.error} />
    </Dialog>
  );
}
