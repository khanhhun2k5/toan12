// Trang chung: đăng nhập, thiết lập lần đầu, chuyển hướng theo vai trò, 404.
import { t } from '@toan12/shared';
import { lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Key, Lock, User } from '../../components/icons';
import { AuthInput, AuthLayout } from '../../features/auth/AuthLayout';
import { api } from '../../lib/api';
import { homeFor, useAuth } from '../../lib/auth';
import { Button, FormErrors, LinkButton, PageSkeleton } from '../../components/ui';

export function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="mx-auto max-w-6xl p-6"><PageSkeleton /></div>;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

const DemoLogin = import.meta.env.MODE === 'demo' ? lazy(() => import('../../demo/DemoLogin')) : null;

export function LoginPage() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const setup = useQuery({ queryKey: ['setup-status'], queryFn: api.auth.setupStatus, retry: false });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (setup.data?.needsSetup) navigate('/setup', { replace: true });
  }, [setup.data, navigate]);

  /** Trang định mở trước khi bị yêu cầu đăng nhập, nếu đúng vai trò */
  const target = (home: string) => {
    const from = (loc.state as { from?: string } | null)?.from;
    return from && (from === home || from.startsWith(home + '/') || from.startsWith(home + '?')) ? from : home;
  };
  if (!loading && user) return <Navigate to={target(homeFor(user.role))} replace />;

  if (DemoLogin) return <DemoLogin />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(username.trim(), password);
      navigate(target(homeFor(u.role)), { replace: true });
    } catch (err) {
      setError(err);
      passwordRef.current?.select(); // gõ lại được ngay
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t('Đăng nhập')}
      subtitle={t('Dành cho gia sư, học sinh và phụ huynh.')}
      footer={
        <>
          <b className="font-semibold text-ink">{t('Quên mật khẩu hoặc chưa có tài khoản?')}</b>{t(' Nhắn gia sư để được cấp tài khoản hoặc đặt lại mật khẩu.')}
        </>
      }
    >
      <form onSubmit={submit} className="grid grid-cols-1 gap-4">
        <AuthInput label={t('Tên đăng nhập')} icon={User} name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" autoFocus required />
        <AuthInput ref={passwordRef} label={t('Mật khẩu')} icon={Lock} type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" enterKeyHint="go" required />
        <FormErrors error={error} />
        <Button type="submit" loading={busy}>
          {t('Đăng nhập')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function SetupPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const setup = useQuery({ queryKey: ['setup-status'], queryFn: api.auth.setupStatus, retry: false });
  const [f, setF] = useState({ token: '', username: '', password: '', displayName: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (setup.data && !setup.data.needsSetup) navigate('/login', { replace: true });
  }, [setup.data, navigate]);

  if (setup.isPending) return <div className="mx-auto max-w-md p-6"><PageSkeleton /></div>;

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.auth.setup({ ...f, username: f.username.trim(), displayName: f.displayName.trim() });
      await login(f.username.trim(), f.password);
      navigate('/t', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout wide title={t('Thiết lập lần đầu')} subtitle={t('Tạo tài khoản gia sư. Mã thiết lập do người cài đặt cung cấp.')}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthInput label={t('Mã thiết lập')} icon={Key} value={f.token} onChange={set('token')} autoComplete="off" required />
          <AuthInput label={t('Tên hiển thị')} icon={User} value={f.displayName} onChange={set('displayName')} autoComplete="name" required />
        </div>
        <AuthInput label={t('Tên đăng nhập')} icon={User} hint={t('3 đến 32 ký tự: chữ thường không dấu, số, . _ -')} value={f.username} onChange={set('username')} autoComplete="username" autoCapitalize="none" required />
        <AuthInput label={t('Mật khẩu')} icon={Lock} hint={t('Ít nhất 6 ký tự.')} type="password" value={f.password} onChange={set('password')} autoComplete="new-password" minLength={6} required />
        <FormErrors error={error} />
        <Button type="submit" loading={busy}>
          {t('Tạo tài khoản gia sư')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="text-2xl font-bold">{t('Không tìm thấy trang')}</h1>
      <p className="text-muted">{t('Đường dẫn này không tồn tại hoặc đã được chuyển đi nơi khác.')}</p>
      <LinkButton to="/" variant="primary">
        {t('Về trang chủ')}
      </LinkButton>
    </div>
  );
}

