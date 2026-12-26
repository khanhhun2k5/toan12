// Khung chung: thanh menu nằm ngang ở trên (máy tính), thanh dưới (điện thoại). Bộ lọc của từng trang nằm ở dải trái (components/layout.tsx).
import { t } from '@toan12/shared';
import { Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { CaretDown, DotsThreeCircle, GraduationCap, Moon, SignOut, Sun, type IconProps } from './icons';
import { useAuth } from '../lib/auth';
import { IS_DEMO } from '../lib/demo';
import { useTheme } from '../lib/hooks';
import { firstName, fmtDayLong } from '../lib/format';

import { hasUnsaved } from '../lib/unsaved';
import { rememberPlace } from '../lib/place';
import { ConfirmDialog, Dialog } from './Dialog';
import { LangButton } from './LangButton';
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
  /** Nhóm mục: bấm để xổ xuống. `to` của nhóm chỉ dùng làm khoá. */
  items?: NavItem[];
  /** Một dòng nói mục này để làm gì, hiện trong nhóm */
  hint?: string;
  /** Máy tính: chỉ hiện icon ở góc phải (mục ít dùng) */
  utility?: boolean;
  /** Đường dẫn khác cũng thuộc nhóm này */
  also?: string[];
}
const within = (n: NavItem, path: string) => [n.to, ...(n.also ?? [])].some((p) => path === p || path.startsWith(p + '/'));
const groupOn = (n: NavItem, path: string) => !!n.items?.some((c) => within(c, path));

const TOP_BUTTON = 'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-nav-muted transition hover:bg-nav-active hover:text-nav-ink focus-visible:outline-white pointer-coarse:size-11';
const TAB = 'flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-xs font-medium';
const TOP_ITEM = 'relative flex h-full items-center gap-2 px-3.5 text-sm font-medium transition focus-visible:-outline-offset-4 focus-visible:outline-white';
const TOP_ON = 'bg-nav-active text-nav-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-reward';
const TOP_OFF = 'text-nav-muted hover:bg-nav-active/60 hover:text-nav-ink';

/** Các mục trong một nhóm: icon, tên, một dòng mô tả */
function GroupLinks({ group, onPick }: { group: NavItem; onPick: () => void }) {
  const qc = useQueryClient();
  const { pathname } = useLocation();
  return (
    <ul className="grid gap-1">
      {group.items!.map((n) => {
        const on = within(n, pathname);
        return (
          <li key={n.to}>
            <Link to={n.to} aria-current={on ? 'page' : undefined} onClick={onPick} onMouseEnter={() => n.prefetch?.(qc)} onFocus={() => n.prefetch?.(qc)} className={cx('flex items-center gap-3 rounded-xl px-2.5 py-2 transition', on ? 'bg-primary-soft' : 'hover:bg-primary-soft')}>
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <n.icon size={22} aria-hidden />
              </span>
              <span className="min-w-0 leading-snug">
                <span className={cx('block font-semibold', on && 'text-primary')}>{n.label}</span>
                {n.hint && <span className="block text-sm text-muted">{n.hint}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Nhóm trên thanh menu máy tính: bấm mở, bấm ra ngoài hoặc Esc thì đóng */
function TopGroup({ group }: { group: NavItem }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
    };
  }, [open]);
  return (
    <div
      ref={box}
      className="relative h-full"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button ref={button} type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cx(TOP_ITEM, groupOn(group, pathname) ? TOP_ON : open ? 'bg-nav-active/60 text-nav-ink' : TOP_OFF)}>
        <group.icon size={20} aria-hidden />
        <span className="whitespace-nowrap">{group.label}</span>
        <CaretDown size={16} className={cx('transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div className="absolute left-0 top-full w-80 rounded-b-2xl border border-t-0 border-line bg-surface p-2 text-ink shadow-2xl">
          <GroupLinks group={group} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

export function AppShell({ nav, roleLabel, search }: { nav: NavItem[]; roleLabel: string; /** Ô tìm kiếm trên thanh tiêu đề (chỉ gia sư) */ search?: ReactNode }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pathname, search: query } = useLocation();
  useEffect(() => rememberPlace(pathname + query), [pathname, query]);
  const [askOut, setAskOut] = useState(false);
  const leave = async () => {
    setAskOut(false);
    await logout();
    navigate('/login', { replace: true });
  };
  const navType = useNavigationType();
  const [more, setMore] = useState(false);
  /** Nhóm đang mở trong hộp thoại (điện thoại) */
  const [sheet, setSheet] = useState<NavItem | null>(null);
  useEffect(() => {
    setMore(false);
    setSheet(null);
    // Mở trang mới thì về đầu trang; bấm Quay lại thì trình duyệt tự khôi phục vị trí cũ
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);
  // Chỉ có một mục (phụ huynh) thì thanh dưới không giúp gì: logo đã dẫn về trang đó
  const tabbar = nav.length > 1;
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
          TOP_ITEM,
          isActive ? TOP_ON : TOP_OFF,
        )
      }
    >
      <n.icon size={20} aria-hidden />
      <span className="whitespace-nowrap">{n.label}</span>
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
    <div className={cx('flex min-h-dvh flex-col fit:h-dvh fit:overflow-hidden print:!h-auto print:!overflow-visible lg:[--tabbar:0px]', tabbar ? '[--tabbar:calc(3.6875rem+max(0.375rem,env(safe-area-inset-bottom)))]' : '[--tabbar:0px]')}>
      <a href="#main" className="fixed left-3 top-3 z-[70] -translate-y-24 rounded-xl bg-primary px-4 py-2.5 font-semibold text-on-primary focus:translate-y-0">
        {t('Bỏ qua điều hướng')}
      </a>
      <header className="no-print sticky top-0 z-40 flex h-13 shrink-0 items-center gap-3 bg-nav pl-4 pr-2 text-nav-ink">
        <Link to={nav[0]!.to} aria-label={t('Toán 12, về trang chủ')} className="flex items-center gap-2 focus-visible:outline-white">
          <GraduationCap size={26} aria-hidden />
          <span className="whitespace-nowrap font-bold tracking-tight">{t('Toán 12')}</span>
        </Link>
        <nav className="hidden h-full lg:flex" aria-label={t('Điều hướng chính')}>
          {nav.filter((n) => !n.utility).map((n) => (n.items ? <TopGroup key={n.to} group={n} /> : top(n)))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          {search}
          <span className="hidden whitespace-nowrap px-2 text-sm text-nav-muted min-[1700px]:block">{fmtDayLong(new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10))}</span>
          <span className="flex min-w-0 items-center gap-2 px-1" title={`${user?.displayName ?? ''}, ${roleLabel}`}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-reward text-sm font-bold text-[#14264f]" aria-hidden>
              {firstName(user?.displayName ?? '').charAt(0).toUpperCase()}
            </span>
            <span className={cx('max-w-36 truncate text-sm font-medium', !!search && 'max-sm:hidden')}>{user?.displayName}</span>
          </span>
          {nav.filter((n) => n.utility).map((n) => (
            <NavLink key={n.to} to={n.to} aria-label={n.label} title={n.label} className={({ isActive }) => cx(TOP_BUTTON, '!hidden lg:!inline-flex', isActive && 'bg-nav-active !text-nav-ink')}>
              <n.icon size={20} aria-hidden />
            </NavLink>
          ))}
          <LangButton className={TOP_BUTTON} />
          <button type="button" className={TOP_BUTTON} aria-label={dark ? t('Chuyển sang giao diện sáng') : t('Chuyển sang giao diện tối')} title={dark ? t('Giao diện sáng') : t('Giao diện tối')} onClick={toggle}>
            {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
          </button>
          <button
            type="button"
            className={cx(TOP_BUTTON, IS_DEMO && 'min-[1440px]:w-auto min-[1440px]:gap-2 min-[1440px]:px-3')}
            aria-label={IS_DEMO ? t('Đổi vai dùng thử') : t('Đăng xuất')}
            title={IS_DEMO ? t('Đổi vai dùng thử') : t('Đăng xuất')}
            onClick={() => (hasUnsaved() ? setAskOut(true) : void leave())}
          >
            <SignOut size={20} aria-hidden />
            {IS_DEMO && <span className="whitespace-nowrap text-sm font-medium max-[1439px]:hidden">{t('Đổi vai')}</span>}
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-[var(--tabbar)] outline-none fit:min-h-0 fit:overflow-y-auto">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      {tabbar && <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex gap-1 border-t border-line bg-surface p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden" aria-label={t('Điều hướng chính')}>
        {nav.filter((n) => !n.more).map((n) =>
          n.items ? (
            <button key={n.to} type="button" aria-haspopup="dialog" onClick={() => setSheet(n)} className={cx(TAB, groupOn(n, pathname) ? 'bg-primary-soft text-primary' : 'text-muted')}>
              <n.icon size={24} weight={groupOn(n, pathname) ? 'bold' : 'regular'} aria-hidden />
              {n.label}
            </button>
          ) : (
            link(n, true)
          ),
        )}
        {hidden.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setMore(true)}
            className={cx(TAB, inMore ? 'bg-primary-soft text-primary' : 'text-muted')}
          >
            <DotsThreeCircle size={24} weight={inMore ? 'fill' : 'regular'} aria-hidden />
            {t('Thêm')}
          </button>
        )}
      </nav>}
      <ConfirmDialog open={askOut} onClose={() => setAskOut(false)} onConfirm={() => void leave()} danger title={t('Đăng xuất khi chưa lưu?')} confirmLabel={t('Đăng xuất')} cancelLabel={t('Ở lại')} message={t('Các thay đổi trên trang này chưa được lưu và sẽ mất.')} />
      <Dialog open={!!sheet} onClose={() => setSheet(null)} title={sheet?.label ?? ''}>
        {sheet && <GroupLinks group={sheet} onPick={() => setSheet(null)} />}
      </Dialog>
      <Dialog open={more} onClose={() => setMore(false)} title={t('Mục khác')}>
        <nav className="grid gap-1" aria-label={t('Mục khác')} onClick={() => setMore(false)}>
          {hidden.map((n) => link(n, false))}
        </nav>
      </Dialog>
    </div>
  );
}
