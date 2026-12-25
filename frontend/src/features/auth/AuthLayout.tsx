// Khung trang đăng nhập và thiết lập lần đầu: trái là form, phải là câu hỏi mẫu (chỉ hiện trên máy tính).
import { LangButton } from '../../components/LangButton';
import { t } from '@toan12/shared';
import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { CheckCircle, Eye, EyeSlash, GraduationCap, Moon, Notebook, Sun, UsersThree, WarningCircle, type Icon } from '../../components/icons';
import { CARD_SHADOW, IconButton, TextInput, cx } from '../../components/ui';
import { useTheme } from '../../lib/hooks';

const ROLES: { icon: Icon; name: string; does: string }[] = [
  { icon: Notebook, name: t('Gia sư'), does: t('Ra đề, chấm bài, ghi buổi học') },
  { icon: GraduationCap, name: t('Học sinh'), does: t('Làm bài, xem điểm và lời giải') },
  { icon: UsersThree, name: t('Phụ huynh'), does: t('Theo dõi kết quả, học phí') },
];

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { dark, toggle } = useTheme();
  useEffect(() => {
    document.title = t('{0} | Toán 12', title);
  }, [title]);
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <div className="flex min-w-0 flex-col">
        {/* Điện thoại: cùng màu với thanh trên của ứng dụng */}
        <header className="flex items-center justify-between gap-3 bg-nav px-5 py-2.5 text-nav-ink lg:bg-transparent lg:px-8 lg:pt-5 lg:text-ink">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white/15 lg:bg-primary lg:text-on-primary">
              <GraduationCap size={22} aria-hidden />
            </span>
            <span className="font-bold tracking-tight">{t('Toán 12 cùng gia sư')}</span>
          </div>
          <div className="flex items-center gap-1">
            <LangButton className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-white/15 lg:hover:bg-primary-soft" />
            <IconButton label={dark ? t('Chuyển sang giao diện sáng') : t('Chuyển sang giao diện tối')} onClick={toggle} className="text-nav-ink! hover:bg-white/15 lg:text-ink! lg:hover:bg-primary-soft">
              {dark ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />}
            </IconButton>
          </div>
        </header>
        <main className="flex flex-1 justify-center px-5 py-8 lg:items-center lg:py-4">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
            <p className="mt-1.5 mb-6 text-muted fit:mb-5">{subtitle}</p>
            {children}
          </div>
        </main>
      </div>
      <Showcase />
    </div>
  );
}

/** Hình vẽ tại chỗ: không tải ảnh ngoài, vào trang nhanh và không lộ lượt truy cập cho bên thứ ba */
function Showcase() {
  return (
    <div className="hidden p-3 lg:block" aria-hidden>
      <div className="hero flex h-full max-h-[calc(100dvh-1.5rem)] flex-col justify-center overflow-hidden rounded-2xl px-8 py-6 xl:px-14">
        <div className="mx-auto grid w-full max-w-xl gap-7 short:gap-5">
          <p className="text-3xl font-bold leading-snug tracking-tight text-balance short:text-2xl">{t('Ra đề, làm bài và chấm\u00a0điểm ở cùng một nơi')}</p>
          <SampleQuestion />
          <ul className="grid grid-cols-3 gap-5">
            {ROLES.map((r) => (
              <li key={r.name} className="border-t border-white/25 pt-3 text-sm leading-snug">
                <span className="flex items-center gap-2 font-semibold">
                  <r.icon size={20} className="shrink-0" /> {r.name}
                </span>
                <span className="mt-1 block text-balance text-white/80">{r.does}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const V = ({ children }: { children: ReactNode }) => <i className="font-serif text-[1.08em]">{children}</i>;

/** Câu hỏi mẫu sau khi chấm. Đáp án đúng: tích phân của x² từ 0 đến 3 bằng 9. */
function SampleQuestion() {
  return (
    <div className={cx('rounded-2xl bg-surface p-5 text-ink short:p-4', CARD_SHADOW)}>
      <p className="leading-relaxed">
        <b>{t('Câu {0}.', 3)}</b>{t(' Diện tích hình phẳng giới hạn bởi đồ thị ')}<V>y</V> = <V>x</V>²{t(', trục hoành và hai đường thẳng ')}<V>x</V> = 0, <V>x</V>{t(' = 3 bằng')}
      </p>
      <div className="mt-3 grid grid-cols-[1.1fr_1fr] items-center gap-5">
        {/* Tỉ lệ thật: 1 đơn vị x = 42px, 1 đơn vị y = 12,5px; parabol là đúng một đường Bézier bậc hai */}
        <svg viewBox="0 0 200 178" className="w-full text-muted">
          <path d="M30 150Q93 150 156 37.5V150Z" className="fill-primary" opacity={0.18} />
          <path d="M0 150H190M30 174V10" fill="none" stroke="currentColor" strokeWidth={1.5} />
          <path d="M185 146l6 4-6 4M26 15l4-6 4 6" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M156 150V37.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
          <path d="M4.8 145.5Q83.6 173.6 162.3 26" pathLength={1} fill="none" className="draw-curve stroke-primary" strokeWidth={3} strokeLinecap="round" />
          <g fill="currentColor" fontSize={14} fontFamily="Georgia, serif">
            <text x={17} y={166}>O</text>
            <text x={152} y={167}>3</text>
            <text x={184} y={167} fontStyle="italic">x</text>
            <text x={14} y={18} fontStyle="italic">y</text>
            <text x={80} y={62} fontStyle="italic" className="fill-ink">y = x²</text>
          </g>
        </svg>
        <ul className="grid gap-2 short:gap-1.5">
          {['3', '6', '9', '27'].map((v, i) => (
            <li key={v} className={cx('flex min-h-10 items-center gap-2.5 rounded-xl border px-3 short:min-h-9', v === '9' ? 'border-good bg-good-soft font-semibold' : 'border-line')}>
              <span className={v === '9' ? 'text-good' : 'text-muted'}>{'ABCD'[i]}.</span>
              <span className="flex-1">{v}</span>
              {v === '9' && <CheckCircle size={20} weight="fill" className="text-good" />}
            </li>
          ))}
        </ul>
      </div>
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
