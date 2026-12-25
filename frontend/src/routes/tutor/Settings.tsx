import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DownloadSimple, GearSix } from '../../components/icons';
import { toExTest, type Question, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { downloadText } from '../../lib/hooks';
import { Async, Button, Card, Field, FormErrors, Skeleton, TextInput, TextArea } from '../../components/ui';
import { Page } from '../../components/layout';
import { ScheduleForm } from '../../features/schedule';
import { PaymentQrForm } from '../../features/paymentQr';
import { useToast } from '../../components/Toast';

export function Settings() {
  return (
    <Page icon={GearSix} title={t('Cài đặt')}>
      <div className="grid items-start gap-3 lg:grid-cols-3">
        <div className="grid gap-3">
          <FeeCard />
          <PaymentInfoCard />
        </div>
        <div className="grid gap-3">
          <Card>
            <h2 className="mb-2 font-semibold">{t('Lịch dạy cố định')}</h2>
            <ScheduleForm />
          </Card>
          <ExportCard />
        </div>
        <div className="grid gap-3">
          <Card>
            <h2 className="mb-2 font-semibold">{t('Mã QR nhận tiền')}</h2>
            <PaymentQrForm />
          </Card>
          <PasswordCard />
        </div>
      </div>
    </Page>
  );
}

function FeeCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['settings'], queryFn: api.settings.get });
  const [fee, setFee] = useState<string | null>(null);
  useEffect(() => {
    if (q.data && fee === null) setFee(String(q.data.feePerSession));
  }, [q.data, fee]);
  const save = useMutation({
    mutationFn: () => api.settings.update({ feePerSession: Number(fee) }),
    onSuccess: () => {
      toast.success(t('Đã lưu đơn giá.'));
      void qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });
  const valid = fee !== null && fee !== '' && Number.isFinite(Number(fee)) && Number(fee) >= 0;
  return (
    <Card>
      <h2 className="mb-2 font-semibold">{t('Đơn giá mỗi buổi')}</h2>
      <Async q={q} skeleton={<Skeleton className="h-24" />}>
        {() => (
          <form
            className="grid gap-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label={t('Số tiền (đồng)')} hint={t('Áp dụng cho các buổi ghi từ giờ. Buổi đã ghi giữ nguyên giá cũ.')}>
              <span className="flex gap-2">
                <TextInput type="number" min={0} step={1000} inputMode="numeric" value={fee ?? ''} onChange={(e) => setFee(e.target.value)} className="min-w-0 flex-1" />
                <Button type="submit" small loading={save.isPending} disabled={!valid} className="shrink-0">
                  {t('Lưu đơn giá')}
                </Button>
              </span>
            </Field>
            <FormErrors error={save.error} />
          </form>
        )}
      </Async>
    </Card>
  );
}

function PaymentInfoCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['settings'], queryFn: api.settings.get });
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => {
    if (q.data && info === null) setInfo(q.data.paymentInfo);
  }, [q.data, info]);
  const save = useMutation({
    mutationFn: () => api.settings.update({ paymentInfo: info ?? '' }),
    onSuccess: () => {
      toast.success(t('Đã lưu thông tin chuyển khoản.'));
      void qc.invalidateQueries({ queryKey: ['fee-report'] });
      void qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });
  return (
    <Card>
      <h2 className="mb-2 font-semibold">{t('Thông tin chuyển khoản')}</h2>
      <Async q={q} skeleton={<Skeleton className="h-24" />}>
        {() => (
          <form
            className="grid gap-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label={t('In ở cuối báo cáo học phí gửi phụ huynh')} hint={t('Ví dụ: tên ngân hàng, số tài khoản, chủ tài khoản. Tối đa 500 ký tự.')}>
              <TextArea rows={2} maxLength={500} value={info ?? ''} onChange={(e) => setInfo(e.target.value)} />
            </Field>
            <FormErrors error={save.error} />
            <div>
              <Button type="submit" loading={save.isPending}>
                {t('Lưu thông tin')}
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
      toast.success(t('Đã đổi mật khẩu.'));
      setOld('');
      setNew('');
      setAgain('');
    },
  });
  const mismatch = again !== '' && again !== newPassword;
  return (
    <Card>
      <h2 className="mb-2 font-semibold">{t('Đổi mật khẩu')}</h2>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Field label={t('Mật khẩu hiện tại')}>
          <TextInput type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" required />
        </Field>
        <Field label={t('Mật khẩu mới')} hint={t('Ít nhất 6 ký tự.')}>
          <TextInput type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" minLength={6} required />
        </Field>
        <Field label={t('Nhập lại mật khẩu mới')} error={mismatch ? t('Hai mật khẩu chưa khớp.') : null}>
          <TextInput type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required invalid={mismatch} />
        </Field>
        <FormErrors error={save.error} />
        <div>
          <Button type="submit" loading={save.isPending} disabled={!oldPassword || newPassword.length < 6 || mismatch || !again}>
            {t('Đổi mật khẩu')}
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
        toast.error(t('Chưa có câu hỏi nào để xuất.'));
        return;
      }
      const tex = all.map((q) => toExTest(q)).join('\n\n');
      downloadText('cau-hoi-ex_test.tex', tex, 'application/x-tex;charset=utf-8');
      toast.success(t('Đã xuất {0} câu.', all.length));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('Không xuất được.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <h2 className="mb-1 font-semibold">{t('Sao lưu câu hỏi')}</h2>
      <p className="mb-2.5 text-sm text-muted">{t('Tải mọi câu hỏi về máy (ex_test, giữ mã TikZ).')}</p>
      <Button variant="secondary" onClick={() => void run()} loading={busy}>
        <DownloadSimple size={20} aria-hidden />{t(' Xuất câu hỏi')}
      </Button>
    </Card>
  );
}
