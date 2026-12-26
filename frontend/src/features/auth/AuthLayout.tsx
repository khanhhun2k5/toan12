// Khung trang đăng nhập và thiết lập lần đầu: một thẻ ở giữa, nền giấy kẻ ô và dải đồ thị hình sin.
// Hình nền là SVG tính tại chỗ: không tải ảnh ngoài, vào trang nhanh và không lộ lượt truy cập cho bên thứ ba.
import { LangButton } from '../../components/LangButton';
import { t } from '@toan12/shared';
import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Eye, EyeSlash, GraduationCap, Moon, Sun, WarningCircle, type Icon } from '../../components/icons';
import { IconButton, TextInput, cx } from '../../components/ui';
import { useTheme } from '../../lib/hooks';

/** `footer`: dải nhạt ở đáy thẻ, dành cho chỉ dẫn phụ */
export function AuthLayout({ title, subtitle, footer, wide, children }: { title: string; subtitle: string; footer?: ReactNode; wide?: boolean; children: ReactNode }) {
  const { dark, toggle } = useTheme();
  useEffect(() => {
    document.title = t('{0} | Toán 12', title);
  }, [title]);
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-bg">
      <Backdrop />
      <header className="flex items-center justify-between gap-3 px-5 py-3 lg:px-8 lg:py-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary text-on-primary">
            <GraduationCap size={22} aria-hidden />
          </span>
          <span className="font-bold tracking-tight">{t('Toán 12 cùng gia sư')}</span>
        </div>
        <div className="flex items-center gap-1">
          <LangButton className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-primary-soft" />
          <IconButton label={dark ? t('Chuyển sang giao diện sáng') : t('Chuyển sang giao diện tối')} onClick={toggle}>
            {dark ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />}
          </IconButton>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-8 pt-4 sm:items-center sm:pb-20 sm:pt-0 short:pb-6">
        <div className={cx('w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_2px_4px_rgb(15_27_51/0.06),0_24px_60px_-20px_rgb(20_38_79/0.35)]', wide ? 'max-w-lg' : 'max-w-md')}>
          <div className="px-6 py-7 sm:px-10 sm:py-9 short:py-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mb-6 mt-1.5 text-muted short:mb-4">{subtitle}</p>
            {children}
          </div>
          {footer && <div className="border-t border-line bg-bg px-6 py-4 text-sm leading-relaxed text-muted sm:px-10">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

const LINES = 46;
const W = 1440;
const H = 900;
/** Họ đường cong y = tổng hai hàm sin, tham số u chạy từ 0 đến 1: các đường nối nhau thành một dải lụa */
const RIBBON = Array.from({ length: LINES }, (_, i) => {
  const u = i / (LINES - 1);
  const points: string[] = [];
  for (let x = -40; x <= W + 40; x += 20) {
    const y = 700 - 0.2 * x + (60 + 150 * u) * Math.sin(x / 260 + 2.2 * u) + 70 * Math.sin(x / 520 - 1.8 * u) + 90 * u;
    points.push(`${x} ${y.toFixed(1)}`);
  }
  return { u, d: `M${points.join('L')}` };
});

function Backdrop() {
  const id = useId();
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
      <div className="graph-paper absolute inset-0" />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={W} y2={0}>
            <stop offset="0" stopColor="#1f5fd6" />
            <stop offset="0.35" stopColor="#16a3d8" />
            <stop offset="0.65" stopColor="#7b61e8" />
            <stop offset="1" stopColor="#f2b705" />
          </linearGradient>
        </defs>
        <g fill="none" stroke={`url(#${id})`} strokeWidth={1.6}>
          {RIBBON.map((l) => (
            <path key={l.u} d={l.d} opacity={0.25 + 0.6 * Math.sin(Math.PI * l.u)} />
          ))}
        </g>
      </svg>
    </div>
  );
}

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; icon: Icon; hint?: string; ref?: Ref<HTMLInputElement> };

/** Ô nhập có icon ở đầu; ô mật khẩu có thêm nút hiện / ẩn và báo đang bật Caps Lock */
export function AuthInput({ label, icon: I, hint, type, onKeyDown, onKeyUp, onBlur, ...rest }: AuthInputProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const secret = type === 'password';
  const readCaps = (e: React.KeyboardEvent<HTMLInputElement>) => secret && setCaps(e.getModifierState('CapsLock'));
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <I size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <TextInput
          {...rest}
          id={id}
          type={secret && shown ? 'text' : type}
          aria-describedby={hint || caps ? `${id}-note` : undefined}
          onKeyDown={(e) => {
            readCaps(e);
            onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            readCaps(e);
            onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCaps(false);
            onBlur?.(e);
          }}
          className={cx('pl-11 focus-visible:outline-offset-[-1px]! fit:min-h-11', secret && 'pr-12')}
        />
        {secret && (
          <IconButton label={shown ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')} aria-pressed={shown} onClick={() => setShown(!shown)} className="absolute right-0.5 top-1/2 -translate-y-1/2 text-muted">
            {shown ? <EyeSlash size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </IconButton>
        )}
      </div>
      {(caps || hint) && (
        <p id={`${id}-note`} className={cx('mt-1.5 flex items-center gap-1.5 text-sm', caps ? 'text-warn' : 'text-muted')}>
          {caps && <WarningCircle size={16} aria-hidden />} {caps ? t('Đang bật Caps Lock.') : hint}
        </p>
      )}
    </div>
  );
}
