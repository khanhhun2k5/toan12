import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DownloadSimple } from '@phosphor-icons/react';
import { toExTest, type Question } from '@toan12/shared';
import { api } from '../../lib/api';
import { downloadText } from '../../lib/hooks';
import { Async, Button, Card, Field, FormErrors, PageHeader, Skeleton, TextInput } from '../../components/ui';
import { useToast } from '../../components/Toast';

export function Settings() {
  return (
    <div className="grid max-w-2xl gap-5">
      <PageHeader title="Cài đặt" />
      <FeeCard />
      <PasswordCard />
      <ExportCard />
    </div>
  );
}

function FeeCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['settings'], queryFn: api.settings.get });
  const [fee, setFee] = useState('');
  useEffect(() => {
    if (q.data) setFee(String(q.data.feePerSession));
  }, [q.data]);
  const save = useMutation({
    mutationFn: () => api.settings.update({ feePerSession: Number(fee) }),
    onSuccess: () => {
      toast.success('Đã lưu đơn giá.');
      void qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });
  const valid = Number.isFinite(Number(fee)) && Number(fee) >= 0 && fee !== '';
  return (
    <Card>
      <h2 className="mb-3 text-lg font-semibold">Đơn giá mỗi buổi</h2>
      <Async q={q} skeleton={<Skeleton className="h-24" />}>
        {() => (
          <form
            className="grid gap-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Số tiền (đồng)" hint="Áp dụng cho các buổi ghi từ giờ. Buổi đã ghi giữ nguyên giá cũ.">
              <TextInput type="number" min={0} step={1000} inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} className="max-w-60" />
            </Field>
            <FormErrors error={save.error} />
            <div>
              <Button type="submit" loading={save.isPending} disabled={!valid}>
                Lưu đơn giá
              </Button>
            </div>
          </form>
        )}
      </Async>
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [again, setAgain] = useState('');
  const save = useMutation({
    mutationFn: () => api.auth.changePassword({ oldPassword, newPassword }),
    onSuccess: () => {
      toast.success('Đã đổi mật khẩu.');
      setOld('');
      setNew('');
      setAgain('');
    },
  });
  const mismatch = again !== '' && again !== newPassword;
  return (
    <Card>
      <h2 className="mb-3 text-lg font-semibold">Đổi mật khẩu</h2>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Field label="Mật khẩu hiện tại">
          <TextInput type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" required />
        </Field>
        <Field label="Mật khẩu mới" hint="Ít nhất 6 ký tự.">
          <TextInput type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" minLength={6} required />
        </Field>
        <Field label="Nhập lại mật khẩu mới" error={mismatch ? 'Hai mật khẩu chưa khớp.' : null}>
          <TextInput type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required invalid={mismatch} />
        </Field>
        <FormErrors error={save.error} />
        <div>
          <Button type="submit" loading={save.isPending} disabled={!oldPassword || newPassword.length < 6 || mismatch || !again}>
            Đổi mật khẩu
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ExportCard() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const all: Question[] = [];
      for (let page = 1; ; page++) {
        const r = await api.questions.list({ page, pageSize: 100 });
        all.push(...r.items);
        if (all.length >= r.total || r.items.length === 0) break;
      }
      if (!all.length) {
        toast.error('Chưa có câu hỏi nào để xuất.');
        return;
      }
      const tex = all.map((q) => toExTest(q)).join('\n\n');
      downloadText('cau-hoi-ex_test.tex', tex, 'application/x-tex;charset=utf-8');
      toast.success(`Đã xuất ${all.length} câu.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không xuất được.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <h2 className="mb-1 text-lg font-semibold">Sao lưu câu hỏi</h2>
      <p className="mb-3 text-muted">Tải toàn bộ câu hỏi về máy dưới dạng file ex_test (.tex). Hình TikZ được giữ nguyên mã gốc.</p>
      <Button variant="secondary" onClick={() => void run()} loading={busy}>
        <DownloadSimple size={20} aria-hidden /> Xuất toàn bộ câu hỏi (ex_test .tex)
      </Button>
    </Card>
  );
}
