// Bộ component giao diện cơ bản (theo UI.md: bo góc thẻ 16px, nút/input 12px, chip tròn).
import { locale, t } from '@toan12/shared';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link } from 'react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CircleNotch, Info, Minus, WarningCircle, Tray, type Icon } from './icons';

export function cx(...a: (string | false | null | undefined)[]): string {
  return a.filter(Boolean).join(' ');
}

export const CARD_SHADOW = 'shadow-[0_1px_2px_rgb(15_27_51/0.08),0_10px_28px_-12px_rgb(20_38_79/0.28)]';

// ---------- Thẻ ----------
export function Card({ className, children, raised = true, ...rest }: { className?: string; children: ReactNode; raised?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-2xl border border-line bg-surface p-4 fit:p-3.5', raised && CARD_SHADOW, className)} {...rest}>
      {children}
    </div>
  );
}

// ---------- Nút ----------
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110 border border-transparent',
  secondary: 'bg-surface text-ink border border-control hover:bg-primary-soft',
  ghost: 'bg-transparent text-ink border border-transparent hover:bg-primary-soft',
  danger: 'bg-bad text-on-primary hover:brightness-110 border border-transparent',
};

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  small?: boolean;
}
export function Button({ variant = 'primary', loading, small, className, children, disabled, type = 'button', ...rest }: BtnProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none',
        small ? 'min-h-10 px-3 text-sm pointer-coarse:min-h-11' : 'min-h-11 px-4 text-base',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading && <CircleNotch size={18} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Link trông như nút */
export function LinkButton({ to, variant = 'secondary', small, className, children, ...rest }: { to: string; variant?: Variant; small?: boolean; className?: string; children: ReactNode } & Omit<React.ComponentProps<typeof Link>, 'to' | 'className'>) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] select-none',
        small ? 'min-h-10 px-3 text-sm pointer-coarse:min-h-11' : 'min-h-11 px-4 text-base',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function IconButton({ label, className, children, ...rest }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('inline-flex size-10 pointer-coarse:size-11 shrink-0 items-center justify-center rounded-xl text-ink transition hover:bg-primary-soft active:scale-[0.98] disabled:opacity-40', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

// ---------- Form: nhãn phía trên ô, lỗi phía dưới ----------
export function Field({ label, error, hint, children, className, group }: { label: string; error?: string | null; hint?: string; children: ReactNode; className?: string; group?: boolean }) {
  const body = (
    <>
      <span className="mb-1.5 block text-sm font-medium text-ink fit:mb-1">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-sm text-bad">
          {error}
        </span>
      )}
    </>
  );
  return group ? (
    <div role="group" aria-label={label} className={cx('block', className)}>
      {body}
    </div>
  ) : (
    <label className={cx('block', className)}>{body}</label>
  );
}

const INPUT = 'w-full rounded-xl border border-control bg-surface px-3.5 min-h-11 text-base text-ink fit:min-h-10 fit:text-sm placeholder:text-muted transition focus-visible:border-primary disabled:opacity-60';
export function TextInput({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; ref?: Ref<HTMLInputElement> }) {
  return <input className={cx(INPUT, invalid && 'border-bad', className)} aria-invalid={invalid || undefined} {...rest} />;
}
export function TextArea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={cx(INPUT, 'py-2.5 leading-relaxed', invalid && 'border-bad', className)} aria-invalid={invalid || undefined} {...rest} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(INPUT, 'pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

/** Mũi tên / Home / End trong nhóm radio hoặc tab: chuyển focus và chọn luôn (mẫu WAI-ARIA). */
export function rovingKeys(e: KeyboardEvent<HTMLElement>, count: number, current: number, pick: (i: number) => void) {
  const step: Record<string, number> = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: count - 1 };
  const to = step[e.key];
  if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  const i = (to + count) % count;
  pick(i);
  (e.currentTarget.children[i] as HTMLElement | undefined)?.focus();
}

/** Nút chọn dạng segmented */
export function Segmented<T extends string | number>({ value, onChange, options, label, small }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; small?: boolean }) {
  const at = options.findIndex((o) => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={(e) => rovingKeys(e, options.length, at, (i) => onChange(options[i]!.value))} className="inline-flex flex-wrap gap-1 rounded-xl border border-control bg-bg p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (at < 0 && o === options[0]) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-lg px-3 font-medium transition active:scale-[0.98]',
              small ? 'min-h-9 text-sm pointer-coarse:min-h-11' : 'min-h-10 text-sm pointer-coarse:min-h-11 md:text-base',
              on ? 'bg-surface text-primary shadow-sm ring-1 ring-primary' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Chip bật/tắt dùng cho bộ lọc */
export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 pointer-coarse:min-h-11 text-sm font-medium transition active:scale-[0.98]',
        active ? 'border-primary bg-primary-soft text-primary' : 'border-control bg-surface text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

export function Chip({ tone = 'muted', children, className }: { tone?: 'muted' | 'primary' | 'good' | 'bad' | 'warn' | 'reward'; children: ReactNode; className?: string }) {
  const tones: Record<string, string> = {
    muted: 'bg-bg text-muted border-line',
    primary: 'bg-primary-soft text-primary border-transparent',
    good: 'bg-good-soft text-good border-transparent',
    bad: 'bg-bad-soft text-bad border-transparent',
    warn: 'bg-warn-soft text-warn border-transparent',
    reward: 'bg-reward/20 text-ink border-transparent',
  };
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

/** Công tắc bật/tắt */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-7 w-12 shrink-0 before:absolute before:-inset-x-1 before:-inset-y-2 items-center rounded-full border transition disabled:opacity-50', checked ? 'border-transparent bg-good' : 'border-control bg-control')}
    >
      <span className={cx('inline-block size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  );
}

// ---------- Trạng thái ----------
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton', className)} aria-hidden />;
}
export function ListSkeleton({ rows = 4, className = 'h-20' }: { rows?: number; className?: string }) {
  return (
    <div className="grid gap-3" role="status" aria-label={t('Đang tải')}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </div>
  );
}
export function PageSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 p-4" role="status" aria-label={t('Đang tải')}>
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

export function EmptyState({ icon, title, hint, action }: { icon?: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-10 text-center fit:py-6">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">{icon ?? <Tray size={34} aria-hidden />}</div>
      <p className="text-xl font-semibold">{title}</p>
      {hint && <p className="max-w-md text-muted">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-bad/40 bg-bad-soft px-6 py-8 text-center">
      <WarningCircle size={36} className="text-bad" aria-hidden />
      <p className="font-medium text-ink">{message || t('Có lỗi kết nối, vui lòng thử lại.')}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {t('Thử lại')}
        </Button>
      )}
    </div>
  );
}

/** Bọc useQuery: skeleton khi tải, lỗi có nút "Thử lại", rỗng có hướng dẫn. */
export function Async<T>({ q, skeleton, isEmpty, empty, children }: { q: UseQueryResult<T>; skeleton?: ReactNode; isEmpty?: (d: T) => boolean; empty?: ReactNode; children: (d: T) => ReactNode }) {
  if (q.isPending) return <>{skeleton ?? <ListSkeleton />}</>;
  if (q.isError) return <ErrorState message={q.error instanceof Error ? q.error.message : undefined} onRetry={() => void q.refetch()} />;
  if (isEmpty?.(q.data)) return <>{empty}</>;
  return <>{children(q.data)}</>;
}

type Tone = 'primary' | 'good' | 'bad' | 'warn' | 'reward' | 'muted';
const TILE: Record<Tone, string> = {
  primary: 'bg-primary-soft text-primary',
  good: 'bg-good-soft text-good',
  bad: 'bg-bad-soft text-bad',
  warn: 'bg-warn-soft text-warn',
  reward: 'bg-reward/25 text-warn',
  muted: 'bg-bg text-muted',
};
/** Icon trong ô màu nhạt: dấu hiệu nhận mục trước khi đọc chữ */
export function IconTile({ icon: I, tone = 'primary', large }: { icon: Icon; tone?: Tone; large?: boolean }) {
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-xl', large ? 'size-12' : 'size-10', TILE[tone])}>
      <I size={large ? 28 : 22} aria-hidden />
    </span>
  );
}

export function SectionTitle({ icon: I, children, id, info, action }: { icon: Icon; children: ReactNode; id?: string; info?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 fit:mb-1.5">
      <div className="flex items-center gap-2">
        <I size={20} className="text-primary" aria-hidden />
        <h2 id={id} className="text-base font-semibold">
          {children}
        </h2>
        {info && <InfoTip text={info} />}
      </div>
      {action}
    </div>
  );
}

/** Nút (i): bấm để xem cách tính. Đóng bằng Esc hoặc bấm ra ngoài. */
export function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" aria-label={t('Cách tính')} aria-expanded={open} aria-describedby={open ? id : undefined} onClick={() => setOpen(!open)} onBlur={() => setOpen(false)} className="inline-flex size-7 items-center justify-center rounded-full text-muted hover:bg-primary-soft hover:text-primary -my-1 pointer-coarse:-my-3 pointer-coarse:size-11">
        <Info size={18} aria-hidden />
      </button>
      {open && (
        <span id={id} role="tooltip" className="absolute left-1/2 top-full z-30 mt-1 w-64 max-w-[70vw] -translate-x-1/2 rounded-xl border border-line bg-surface p-3 text-left text-sm font-normal leading-relaxed text-ink shadow-lg">
          {text}
        </span>
      )}
    </span>
  );
}

/** Mức thay đổi so với kỳ trước: mũi tên + số, không chỉ dựa vào màu */
export function Delta({ value, text, goodWhenUp = true }: { value: number; text: string; goodWhenUp?: boolean }) {
  const flat = value === 0;
  const I = flat ? Minus : value > 0 ? ArrowUp : ArrowDown;
  return (
    <span className={cx('inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-sm font-semibold tnum', flat ? 'bg-bg text-muted' : value > 0 === goodWhenUp ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad')}>
      <I size={15} weight="bold" aria-hidden />
      <span className="sr-only">{flat ? t('Không đổi') : value > 0 ? t('Tăng') : t('Giảm')}</span>
      {text}
    </span>
  );
}

/** Thẻ số liệu một hàng: icon, nhãn, số lớn, thay đổi; hình nhỏ nằm bên phải */
export function Stat({ label, value, unit, hint, hintTone, tone, icon, delta, info, children }: { label: string; value: ReactNode; unit?: string; hint?: string; /** focus: dòng phụ là việc cần chú ý */ hintTone?: 'focus'; tone?: 'bad' | 'good' | 'warn' | 'focus'; icon?: Icon; delta?: ReactNode; info?: string; children?: ReactNode }) {
  return (
    <Card className="flex min-w-0 items-center gap-3 !px-3.5 !py-2.5 phone:!px-3 phone:!py-2">
      {icon && (
        <span className="hidden sm:inline-flex fit:max-xl:hidden">
          <IconTile icon={icon} tone={tone === 'focus' ? 'warn' : (tone ?? 'primary')} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p className="text-sm font-medium leading-tight text-muted fit:truncate">{label}</p>
          {info && <InfoTip text={info} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className={cx('whitespace-nowrap text-2xl font-bold leading-tight tnum phone:text-xl', tone === 'bad' && 'text-bad', tone === 'focus' && 'text-focus')}>
            {value}
            {unit && <span className="text-base font-semibold text-muted">{unit}</span>}
          </p>
          {delta}
        </div>
        {hint && <p className={cx('text-xs phone:leading-snug fit:truncate', hintTone ? 'font-semibold text-focus' : 'text-muted short:hidden')} title={hint}>{hint}</p>}
      </div>
      {children && <div className="hidden w-24 shrink-0 min-[1700px]:block">{children}</div>}
    </Card>
  );
}

/** Vòng điểm nhỏ: cung tròn theo thang 10, số ở giữa */
export function ScoreRing({ score, size = 48 }: { score: number; size?: number }) {
  const c = 2 * Math.PI * 20;
  const tone = score >= 8 ? 'text-good' : score < 5 ? 'text-bad' : 'text-primary';
  const label = score.toLocaleString(locale(), { maximumFractionDigits: 1 });
  return (
    <span role="img" aria-label={t('{0} điểm', label)} className={cx('relative inline-flex shrink-0 items-center justify-center', tone)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r="20" fill="none" className="stroke-line" strokeWidth="4" />
        <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 10) * c} ${c}`} />
      </svg>
      <span className="text-sm font-bold text-ink tnum" aria-hidden>
        {label}
      </span>
    </span>
  );
}

/** Danh sách tab */
export function Tabs<T extends string>({ value, onChange, tabs, label }: { value: T; onChange: (v: T) => void; tabs: readonly { value: T; label: string; icon?: Icon }[]; label?: string }) {
  const at = tabs.findIndex((t) => t.value === value);
  return (
    <div role="tablist" aria-label={label} onKeyDown={(e) => rovingKeys(e, tabs.length, at, (i) => onChange(tabs[i]!.value))} className="flex overflow-x-auto border-b border-line fit:border-0">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1}
          onClick={() => onChange(t.value)}
          className={cx(
            '-mb-px min-h-11 flex-1 whitespace-nowrap border-b-2 px-1.5 text-sm font-semibold transition sm:flex-none sm:px-3.5 fit:mb-0 fit:min-h-10',
            t.value === value ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          <span className="inline-flex flex-col items-center justify-center gap-0.5 sm:flex-row sm:gap-2">
            {t.icon && <t.icon size={20} aria-hidden />}
            {t.label}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Hiển thị lỗi form (nhiều dòng) */
export function FormErrors({ error }: { error: unknown }) {
  if (!error) return null;
  const e = error as { message?: string; errors?: string[] };
  const lines = e.errors && e.errors.length ? e.errors : [e.message || t('Có lỗi xảy ra, vui lòng thử lại.')];
  return (
    <div role="alert" className="rounded-xl border border-bad/40 bg-bad-soft px-3.5 py-2.5 text-sm text-bad">
      {lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </div>
  );
}

/** Focus vào phần tử khi mount */
export function useAutoFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
