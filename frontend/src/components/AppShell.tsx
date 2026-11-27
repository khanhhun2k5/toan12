import { Suspense, type ComponentType } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { GraduationCap, Moon, SignOut, Sun, type IconProps } from '@phosphor-icons/react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/hooks';
import { IconButton, PageSkeleton, cx } from './ui';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<IconProps>;
  end?: boolean;
  /** Gọi khi rê chuột vào liên kết để nạp trước dữ liệu */
  prefetch?: (qc: ReturnType<typeof useQueryClient>) => void;
}

export function AppShell({ nav, roleLabel }: { nav: NavItem[]; roleLabel: string }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const link = (n: NavItem, mobile: boolean) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.end}
      onMouseEnter={() => n.prefetch?.(qc)}
      onFocus={() => n.prefetch?.(qc)}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-3 rounded-xl font-medium transition active:scale-[0.98]',
          mobile ? 'min-w-16 flex-1 flex-col gap-0.5 px-2 py-1.5 text-xs' : 'min-h-11 px-3 text-base',
          isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-primary-soft hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <n.icon size={mobile ? 24 : 22} weight={isActive ? 'fill' : 'regular'} aria-hidden />
          <span className="whitespace-nowrap">{n.label}</span>
        </>
      )}
    </NavLink>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line bg-surface p-4 lg:flex" aria-label="Điều hướng chính">
        <div className="mb-4 flex items-center gap-2 px-2 text-primary">
          <GraduationCap size={30} weight="duotone" aria-hidden />
          <span className="text-lg font-bold tracking-tight">Toán 12</span>
        </div>
        <nav className="grid gap-1">{nav.map((n) => link(n, false))}</nav>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-2 lg:hidden text-primary">
            <GraduationCap size={26} weight="duotone" aria-hidden />
            <span className="font-bold">Toán 12</span>
          </div>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate font-semibold">{user?.displayName}</p>
            <p className="text-sm text-muted">{roleLabel}</p>
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-1 max-w-32 truncate text-sm font-medium lg:hidden">{user?.displayName}</span>
            <IconButton label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} onClick={toggle}>
              {dark ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />}
            </IconButton>
            <IconButton
              label="Đăng xuất"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              <SignOut size={22} aria-hidden />
            </IconButton>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 pb-28 md:px-8 lg:pb-10">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t border-line bg-surface p-1.5 lg:hidden" aria-label="Điều hướng chính">
        {nav.map((n) => link(n, true))}
      </nav>
    </div>
  );
}
