// Khung chung: thanh menu nằm ngang ở trên (máy tính), thanh dưới (điện thoại). Bộ lọc của từng trang nằm ở dải trái (components/layout.tsx).
import { Suspense, useEffect, useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { DotsThreeCircle, GraduationCap, Moon, SignOut, Sun, type IconProps } from './icons';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/hooks';
import { firstName, fmtDayLong } from '../lib/format';

import { Dialog } from './Dialog';
import { PageSkeleton, cx } from './ui';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<IconProps>;
  end?: boolean;
  /** Trên điện thoại nằm trong mục "Thêm" thay vì thanh dưới (thanh dưới tối đa 5 ô) */
  more?: boolean;
  /** Gọi khi rê chuột vào liên kết để nạp trước dữ liệu */
  prefetch?: (qc: ReturnType<typeof useQueryClient>) => void;
}

const TOP_BUTTON = 'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-nav-muted transition hover:bg-nav-active hover:text-nav-ink focus-visible:outline-white pointer-coarse:size-11';

export function AppShell({ nav, roleLabel }: { nav: NavItem[]; roleLabel: string }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const [more, setMore] = useState(false);
  useEffect(() => {
    setMore(false);
    // Mở trang mới thì về đầu trang; bấm Quay lại thì trình duyệt tự khôi phục vị trí cũ
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);
  const hidden = nav.filter((n) => n.more);
  const inMore = hidden.some((n) => pathname.startsWith(n.to));
  const warm = (n: NavItem) => ({ onMouseEnter: () => n.prefetch?.(qc), onFocus: () => n.prefetch?.(qc) });

  const top = (n: NavItem) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.end}
      title={n.label}
      {...warm(n)}
      className={({ isActive }) =>
        cx(
          'relative flex h-full items-center gap-1.5 px-2.5 text-sm font-medium transition focus-visible:outline-white',
          isActive ? 'bg-nav-active text-nav-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-reward' : 'text-nav-muted hover:bg-nav-active/60 hover:text-nav-ink',
        )
      }
    >
      <n.icon size={20} aria-hidden />
      <span className={cx('whitespace-nowrap', nav.length > 6 && 'sr-only xl:not-sr-only')}>{n.label}</span>
    </NavLink>
  );

  const link = (n: NavItem, mobile: boolean) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.end}
      {...warm(n)}
      className={({ isActive }) =>
        cx(
          'flex items-center rounded-xl font-medium transition active:scale-[0.98]',
          mobile ? 'min-h-13 min-w-0 flex-1 flex-col justify-center gap-0.5 px-1 py-1.5 text-xs' : 'min-h-11 gap-3 px-3 text-base',
          isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-primary-soft hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <n.icon size={mobile ? 24 : 22} weight={isActive ? 'bold' : 'regular'} aria-hidden />
          <span className="whitespace-nowrap">{n.label}</span>
        </>
      )}
    </NavLink>
  );

  return (
    <div className="flex min-h-dvh flex-col fit:h-dvh fit:overflow-hidden print:!h-auto print:!overflow-visible">
      <a href="#main" className="fixed left-3 top-3 z-[70] -translate-y-24 rounded-xl bg-primary px-4 py-2.5 font-semibold text-on-primary focus:translate-y-0">
        Bỏ qua điều hướng
      </a>
      <header className="no-print sticky top-0 z-40 flex h-13 shrink-0 items-center gap-3 bg-nav pl-4 pr-2 text-nav-ink">
        <Link to={nav[0]!.to} aria-label="Toán 12, về trang chủ" className="flex items-center gap-2 focus-visible:outline-white">
          <GraduationCap size={26} aria-hidden />
          <span className="whitespace-nowrap font-bold tracking-tight">Toán 12</span>
        </Link>
        <nav className="hidden h-full lg:flex" aria-label="Điều hướng chính">
          {nav.map(top)}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          <span className="hidden whitespace-nowrap px-2 text-sm text-nav-muted min-[1500px]:block">{fmtDayLong(new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10))}</span>
          <span className="flex min-w-0 items-center gap-2 px-1" title={`${user?.displayName ?? ''}, ${roleLabel}`}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-reward text-sm font-bold text-[#14264f]" aria-hidden>
              {firstName(user?.displayName ?? '').charAt(0).toUpperCase()}
            </span>
            <span className={cx('max-w-36 truncate text-sm font-medium', nav.length > 6 && 'lg:sr-only min-[1400px]:not-sr-only')}>{user?.displayName}</span>
          </span>
          <button type="button" className={TOP_BUTTON} aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} title={dark ? 'Giao diện sáng' : 'Giao diện tối'} onClick={toggle}>
            {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
          </button>
          <button
            type="button"
            className={TOP_BUTTON}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            <SignOut size={20} aria-hidden />
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-20 outline-none lg:pb-0 fit:min-h-0 fit:overflow-y-auto">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex gap-1 border-t border-line bg-surface p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Điều hướng chính">
        {nav.filter((n) => !n.more).map((n) => link(n, true))}
        {hidden.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setMore(true)}
            className={cx('flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-xs font-medium', inMore ? 'bg-primary-soft text-primary' : 'text-muted')}
          >
            <DotsThreeCircle size={24} weight={inMore ? 'fill' : 'regular'} aria-hidden />
            Thêm
          </button>
        )}
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title="Mục khác">
        <nav className="grid gap-1" aria-label="Mục khác" onClick={() => setMore(false)}>
          {hidden.map((n) => link(n, false))}
        </nav>
      </Dialog>
    </div>
  );
}
