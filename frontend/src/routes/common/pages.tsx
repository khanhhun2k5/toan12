// Trang chung: đăng nhập, thiết lập lần đầu, chuyển hướng theo vai trò, 404.
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from '@phosphor-icons/react';
import { api } from '../../lib/api';
import { homeFor, useAuth } from '../../lib/auth';
import { Button, Field, FormErrors, LinkButton, PageSkeleton, TextInput } from '../../components/ui';

export function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="mx-auto max-w-6xl p-6"><PageSkeleton /></div>;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-primary">
            <GraduationCap size={34} weight="duotone" aria-hidden />
            <span className="text-xl font-bold tracking-tight">Toán 12 cùng gia sư</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
          <p className="mt-1 mb-6 text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
      <div className="hidden p-4 lg:block">
        <img
          src="https://picsum.photos/seed/toan12-hoc-tap/900/1100"
          width={900}
          height={1100}
          alt="Góc học tập gọn gàng với sách và bút"
          className="h-full max-h-[calc(100dvh-2rem)] w-full rounded-2xl object-cover"
          fetchPriority="high"
        />
      </div>
    </div>
  );
}

export function LoginPage() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const setup = useQuery({ queryKey: ['setup-status'], queryFn: api.auth.setupStatus, retry: false });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (setup.data?.needsSetup) navigate('/setup', { replace: true });
  }, [setup.data, navigate]);

  if (!loading && user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(username.trim(), password);
      const from = (loc.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith(homeFor(u.role)) ? from : homeFor(u.role), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Đăng nhập" subtitle="Vào lớp học Toán 12 của em.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Tên đăng nhập">
          <TextInput value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoFocus required />
        </Field>
        <Field label="Mật khẩu">
          <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>
        <FormErrors error={error} />
        <Button type="submit" loading={busy}>
          Đăng nhập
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
    <AuthLayout title="Thiết lập lần đầu" subtitle="Tạo tài khoản gia sư. Mã thiết lập do người cài đặt hệ thống cung cấp.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Mã thiết lập">
          <TextInput value={f.token} onChange={set('token')} autoComplete="off" required />
        </Field>
        <Field label="Tên hiển thị">
          <TextInput value={f.displayName} onChange={set('displayName')} autoComplete="name" required />
        </Field>
        <Field label="Tên đăng nhập" hint="3 đến 32 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới, gạch ngang.">
          <TextInput value={f.username} onChange={set('username')} autoComplete="username" autoCapitalize="none" required />
        </Field>
        <Field label="Mật khẩu" hint="Ít nhất 6 ký tự.">
          <TextInput type="password" value={f.password} onChange={set('password')} autoComplete="new-password" minLength={6} required />
        </Field>
        <FormErrors error={error} />
        <Button type="submit" loading={busy}>
          Tạo tài khoản gia sư
        </Button>
      </form>
    </AuthLayout>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
      <p className="text-muted">Đường dẫn này không tồn tại hoặc đã được chuyển đi nơi khác.</p>
      <LinkButton to="/" variant="primary">
        Về trang chủ
      </LinkButton>
    </div>
  );
}

