// Khung trang vừa một màn hình: bộ lọc ở dải trái (thu gọn được), tiêu đề và nút ở trên, nội dung lấp phần còn lại.
// Danh sách dài không cuộn: Fit tự tính số dòng vừa khung rồi chia trang.
import { t } from '@toan12/shared';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router';
import { CaretDown, CaretLeft, CaretRight, FunnelSimple, SidebarCollapse, SidebarExpand, X, type Icon } from './icons';
import { Button, IconButton, IconTile, cx, rovingKeys } from './ui';
import { useNoScroll, useSize } from '../lib/hooks';
import { Dialog } from './Dialog';

const PANEL_KEY = 'toan12:panel-slim';
const readSlim = () => {
  try {
    return localStorage.getItem(PANEL_KEY) === '1';
  } catch {
    return false;
  }
};

export interface PanelProps {
  title?: string;
  icon?: Icon;
  /** Số bộ lọc đang bật, hiện cả khi dải thu gọn */
  active?: number;
  onClear?: () => void;
  /** Điện thoại: luôn mở (nội dung chính, không phải bộ lọc) */
  open?: boolean;
  /** false: điện thoại không cần nút lọc vì nội dung này đã có sẵn trong trang */
  phone?: boolean;
  /** Nội dung tự lấp chiều cao và chia trang (danh sách đề), không cuộn cả dải */
  fill?: boolean;
  children: ReactNode;
}

/** Dải bên trái: bộ lọc hoặc thông tin chọn nhanh. */
function SidePanel({ title = t('Bộ lọc'), icon: I = FunnelSimple, active = 0, onClear, open, phone = true, fill, children }: PanelProps) {
  const fit = useNoScroll();
  const [slim, setSlim] = useState(readSlim);
  const [mobile, setMobile] = useState(false);
  const id = useId();
  const toggle = () => {
    try {
      localStorage.setItem(PANEL_KEY, slim ? '0' : '1');
    } catch {
      /* bị chặn lưu: chỉ áp dụng cho lần mở này */
    }
    setSlim(!slim);
  };
  const badge = active > 0 && <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary tnum">{active}</span>;
  // Điện thoại: một nút nhỏ ở góc tiêu đề, bấm mở hộp lọc; không đẩy nội dung xuống
  if (!fit && !open)
    return phone ? (
      <>
        <IconButton label={active ? t('{0}, đang bật {1}', title, active) : title} aria-haspopup="dialog" onClick={() => setMobile(true)} className={cx('no-print !absolute right-4 top-3 border', active ? 'border-primary bg-primary-soft text-primary' : 'border-control bg-surface')}>
          <I size={20} aria-hidden />
          {active > 0 && <span className="absolute -right-1.5 -top-1.5">{badge}</span>}
        </IconButton>
        <Dialog
          open={mobile}
          onClose={() => setMobile(false)}
          title={title}
          footer={
            <>
              {active > 0 && onClear && (
                <Button variant="secondary" onClick={onClear}>
                  {t('Bỏ lọc')}
                </Button>
              )}
              <Button onClick={() => setMobile(false)}>{t('Xem kết quả')}</Button>
            </>
          }
        >
          {children}
        </Dialog>
      </>
    ) : null;
  return (
    <aside aria-label={title} className={cx('no-print min-w-0 [grid-area:panel] fit:flex fit:min-h-0 fit:flex-col fit:border-r fit:border-line fit:bg-surface', slim ? 'fit:w-12' : 'fit:w-58')}>
      <div className={cx('hidden h-12 shrink-0 items-center gap-2 fit:flex', slim ? 'justify-center' : 'border-b border-line pl-3.5 pr-1.5')}>
        {!slim && (
          <>
            <I size={18} className="text-primary" aria-hidden />
            <h2 className="truncate text-sm font-semibold">{title}</h2>
            {badge}
          </>
        )}
        <span className={cx('flex', !slim && 'ml-auto')}>
          {!slim && active > 0 && onClear && (
            <IconButton label={t('Bỏ lọc')} onClick={onClear} className="!size-9">
              <X size={18} aria-hidden />
            </IconButton>
          )}
          <IconButton label={slim ? t('Mở rộng: {0}', title) : t('Thu gọn: {0}', title)} aria-expanded={!slim} aria-controls={id} onClick={toggle} className="!size-9">
            {slim ? <SidebarExpand size={20} aria-hidden /> : <SidebarCollapse size={20} aria-hidden />}
          </IconButton>
        </span>
      </div>
      {slim && (
        <button type="button" onClick={toggle} tabIndex={-1} aria-hidden className="hidden flex-1 flex-col items-center gap-2 pt-1 text-sm font-semibold text-muted hover:text-primary fit:flex">
          <I size={18} />
          {badge}
          <span className="[writing-mode:vertical-rl]">{title}</span>
        </button>
      )}
      <div id={id} className={cx('gap-3 fit:min-h-0 fit:flex-1 fit:p-3.5', fill ? 'flex-col' : 'content-start fit:overflow-y-auto', open ? (fill ? 'flex' : 'grid') : 'hidden', slim ? 'fit:hidden' : fill ? 'fit:flex' : 'fit:grid')}>
        {children}
        {!fill && <ScrollMore />}
      </div>
    </aside>
  );
}

// Điện thoại: một nút thì nằm cùng dòng tiêu đề; từ hai nút thì thành một hàng nút đều nhau bên dưới
const ACTIONS = 'phone:order-2 phone:has-[>:nth-child(2)]:order-4 phone:has-[>:nth-child(2)]:w-full phone:has-[>:nth-child(2)]:[&>*]:flex-1 phone:has-[>:nth-child(2)]:[&>*]:!px-1.5 phone:has-[>:nth-child(2)]:[&>*]:whitespace-nowrap phone:has-[>:nth-child(2)]:[&>*]:text-sm phone:has-[>:nth-child(3)]:[&_svg]:hidden';
/** Nút chính của trang soạn / xem từng câu: dính ở đáy màn hình, trong tầm ngón cái */
const STICKY = 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[var(--tabbar)] max-lg:z-30 max-lg:border-t max-lg:border-line max-lg:bg-surface max-lg:px-4 max-lg:py-2 max-lg:[&>button]:flex-1 max-lg:[&>a]:flex-1 max-lg:has-[>:nth-child(3)]:[&_svg]:hidden max-lg:has-[>:nth-child(3)]:[&>*]:whitespace-nowrap';

/** Một trang: dải trái, dòng tiêu đề, nội dung. Trên máy tính cả ba nằm trong một màn hình. */
export function Page({ title, icon, back, tabs, actions, stickyActions, panel, children }: { stickyActions?: boolean; title: string; icon?: Icon; back?: { to: string; label: string }; tabs?: ReactNode; actions?: ReactNode; panel?: PanelProps | null; children: ReactNode }) {
  useEffect(() => {
    document.title = t('{0} | Toán 12', title);
  }, [title]);
  return (
    <div className={cx("relative grid grid-cols-[minmax(0,1fr)] gap-3 p-4 phone:pt-3 [grid-template-areas:'head'_'panel'_'body'] fit:h-full fit:grid-cols-[auto_minmax(0,1fr)] fit:grid-rows-[auto_minmax(0,1fr)] fit:gap-0 fit:p-0 fit:[grid-template-areas:'panel_head'_'panel_body']", stickyActions && !!actions && 'max-lg:pb-20')}>
      <header className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 phone:min-h-11 phone:gap-x-2 [grid-area:head] fit:min-h-13 fit:flex-nowrap fit:px-4 fit:pt-2">
        <div className="flex min-w-0 items-center gap-2.5 phone:flex-1">
          {back ? (
            <Link to={back.to} state={{ back: true }} aria-label={back.label} title={back.label} className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-control bg-surface text-primary hover:bg-primary-soft">
              <CaretLeft size={20} aria-hidden />
            </Link>
          ) : (
            icon && (
              <span className="hidden fit:inline-flex">
                <IconTile icon={icon} />
              </span>
            )
          )}
          <h1 className="min-w-0 text-xl font-bold tracking-tight phone:line-clamp-2 phone:leading-tight fit:truncate" title={title}>
            {title}
          </h1>
        </div>
        {/* Chỗ của nút lọc (đặt tuyệt đối ở góc) */}
        {panel && !panel.open && panel.phone !== false && <span className="order-3 size-11 shrink-0 fit:hidden" aria-hidden />}
        {tabs && <div className="w-full min-w-0 phone:order-3 fit:w-auto fit:shrink-0">{tabs}</div>}
        {actions && <div className={cx('flex flex-wrap items-center gap-2 fit:ml-auto fit:shrink-0 fit:flex-nowrap', stickyActions ? STICKY : ACTIONS)}>{actions}</div>}
      </header>
      {panel && <SidePanel {...panel} />}
      <div className="flex min-w-0 flex-col gap-3 [grid-area:body] fit:min-h-0 fit:p-4 fit:pt-2">{children}</div>
    </div>
  );
}

/** Nhóm trong dải lọc: nhãn nhỏ phía trên */
export function PanelField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1">
      <span className="text-xs font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

/** Bộ lọc dạng danh sách chọn một, xếp dọc hoặc hai cột, có thể kèm số lượng. Không viền: chỉ mục đang chọn có nền. */
export function Slicer<T extends string>({ label, value, onChange, options, cols = 1 }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number; icon?: ReactNode }[]; cols?: 1 | 2 }) {
  const at = options.findIndex((o) => o.value === value);
  const id = useId();
  return (
    <div className="grid gap-1">
      <p id={id} className="text-xs font-semibold text-muted">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={(e) => rovingKeys(e, options.length, at, (i) => onChange(options[i]!.value))} className={cx('grid gap-0.5', cols === 2 ? 'grid-cols-2' : 'grid-cols-2 fit:grid-cols-1')}>
        {options.map((o, i) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (at < 0 && i === 0) ? 0 : -1}
              onClick={() => onChange(o.value)}
              className={cx('flex min-h-8 min-w-0 items-center gap-1.5 rounded-lg px-2 text-left text-sm transition active:scale-[0.98] pointer-coarse:min-h-11', on ? 'bg-primary-soft font-semibold text-primary' : 'text-ink hover:bg-bg')}
            >
              {o.icon}
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              {o.count !== undefined && <span className={cx('text-xs tnum', !on && 'text-muted')}>{o.count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Pager({ page, pages, onPage, label }: { page: number; pages: number; onPage: (p: number) => void; label?: ReactNode }) {
  return (
    <nav aria-label={t('Phân trang')} className="flex h-9 shrink-0 items-center gap-1 pointer-coarse:h-12">
      {label && <span className="truncate text-xs text-muted tnum">{label}</span>}
      <span className="ml-auto flex items-center gap-1">
        <IconButton label={t('Trang trước')} className="!size-8 pointer-coarse:!size-11" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <CaretLeft size={18} aria-hidden />
        </IconButton>
        <span className="text-sm font-medium tnum" aria-live="polite">
          {t('Trang {0}/{1}', page, pages)}
        </span>
        <IconButton label={t('Trang sau')} className="!size-8 pointer-coarse:!size-11" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <CaretRight size={18} aria-hidden />
        </IconButton>
      </span>
    </nav>
  );
}

const PAGER = 36;
const rowsIn = (h: number, row: number, gap: number) => Math.max(1, Math.floor((h + gap + 1) / (row + gap)));

/** Số dòng vừa khung, dùng khi máy chủ chia trang. 0 = chưa đo xong. */
export function useFitRows(row: number, gap = 0, mobile = 10) {
  const fit = useNoScroll();
  const { ref, height } = useSize<HTMLDivElement>();
  return { ref, rows: fit ? (height ? rowsIn(height, row, gap) : 0) : mobile };
}

const pagesSeen = new Map<string, number>();
/**
 * Danh sách vừa khít khung chứa. `row` là chiều cao một dòng, `head` là phần cố định phía trên (đầu bảng).
 * Đổi `resetKey` để về trang đầu; `reveal` là vị trí cần nhìn thấy (vd: câu vừa thêm).
 */
export function Fit<T>({ items, row, gap = 0, head = 0, minCol, mobile = 8, resetKey, reveal, remember, unit = t('mục'), children }: { /** Tên danh sách: quay lại từ trang chi tiết thì mở đúng trang đang xem */ remember?: string; items: T[]; row: number; gap?: number; head?: number; minCol?: number; mobile?: number; resetKey?: string; reveal?: number; unit?: string; children: (slice: T[], info: { cols: number; start: number }) => ReactNode }) {
  const fit = useNoScroll();
  const { ref, width, height } = useSize<HTMLDivElement>();
  const loc = useLocation();
  const returning = useNavigationType() === 'POP' || !!(loc.state as { back?: boolean } | null)?.back;
  const place = remember && `${remember} ${loc.pathname}${loc.search}`;
  const [page, setPage] = useState(() => (place && returning && pagesSeen.get(place)) || 1);
  useEffect(() => {
    if (place) pagesSeen.set(place, page);
  }, [place, page]);
  const cols = fit && minCol ? Math.max(1, Math.floor((width + gap) / (minCol + gap))) : 1;
  const whole = rowsIn(height - head, row, gap) * cols;
  const per = !fit ? mobile : items.length <= whole ? whole : rowsIn(height - head - PAGER, row, gap) * cols;
  const pages = Math.max(1, Math.ceil(items.length / per));
  const at = Math.min(page, pages);
  const lastReset = useRef(resetKey);
  useEffect(() => {
    if (lastReset.current === resetKey) return;
    lastReset.current = resetKey;
    setPage(1);
  }, [resetKey]);
  useEffect(() => {
    if (reveal !== undefined && reveal >= 0) setPage(Math.floor(reveal / per) + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);
  const start = (at - 1) * per;
  return (
    <div ref={ref} className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
      <div className="min-w-0 fit:min-h-0 fit:flex-1">{children(items.slice(start, start + per), { cols, start })}</div>
      {pages > 1 && <Pager page={at} pages={pages} onPage={setPage} label={`${items.length} ${unit}`} />}
    </div>
  );
}

export interface NumberItem {
  key: string;
  label: string;
  tone?: 'good' | 'bad' | 'warn' | 'primary' | 'none';
  hint?: string;
}
/** good để trung tính: chỉ câu sai nổi lên, và có thêm dấu x nên không phụ thuộc màu */
const NUM = { good: 'border-line bg-surface text-ink hover:border-control', bad: 'border-bad/50 bg-bad-soft text-bad', warn: 'border-warn bg-warn-soft text-warn', primary: 'border-primary bg-primary-soft text-primary', none: 'border-control bg-surface text-muted hover:text-ink' };
/** Dãy số câu: xem từng câu một thay vì cuộn cả đề */
export function NumberStrip({ items, at, onAt, scroll }: { items: NumberItem[]; at: number; onAt: (i: number) => void; scroll?: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  // Điện thoại: dãy số cuộn ngang, luôn giữ câu đang xem trong tầm nhìn
  useEffect(() => {
    const ul = list.current;
    const li = ul?.children[at] as HTMLElement | undefined;
    if (scroll && ul && li) ul.scrollLeft = li.offsetLeft - ul.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2;
  }, [at, scroll]);
  return (
    <ul ref={list} className={cx('flex gap-1.5', scroll ? 'overflow-x-auto p-1 fit:flex-wrap fit:overflow-visible' : 'flex-wrap')} aria-label={t('Danh sách câu hỏi')}>
      {items.map((x, i) => (
        <li key={x.key}>
          <button
            type="button"
            aria-current={i === at ? 'true' : undefined}
            aria-label={t('Câu {0}{1}', x.label, x.hint ? `, ${x.hint}` : '')}
            title={x.hint}
            onClick={() => onAt(i)}
            className={cx('relative size-8 rounded-lg border text-sm font-semibold tnum transition active:scale-95 pointer-coarse:size-11', NUM[x.tone ?? 'none'], i === at && 'outline-2 outline-offset-1 outline-primary')}
          >
            {x.label}
            {x.tone === 'bad' && (
              <span className="absolute -right-1 -top-1 inline-flex size-3.5 items-center justify-center rounded-full bg-bad text-on-primary" aria-hidden>
                <X size={10} weight="bold" />
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
/** Hai nút câu trước, câu sau */
export function StepButtons({ at, count, onAt }: { at: number; count: number; onAt: (i: number) => void }) {
  return (
    <div className="flex items-center gap-2 max-lg:flex-1 max-lg:[&>*]:flex-1">
      <Button small variant="secondary" disabled={at <= 0} onClick={() => onAt(at - 1)}>
        <CaretLeft size={16} aria-hidden />{t(' Câu trước')}
      </Button>
      <Button small variant="secondary" disabled={at >= count - 1} onClick={() => onAt(at + 1)}>
        {t('Câu sau ')}<CaretRight size={16} aria-hidden />
      </Button>
    </div>
  );
}
/**
 * Đặt cuối một khung cuộn: khi còn nội dung bên dưới thì hiện nút mũi tên, bấm để cuộn tiếp.
 * Không có nó, ô bị cắt ở mép dưới trông như lỗi.
 */
export function ScrollMore({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const check = () => setMore(box.scrollHeight - box.clientHeight - box.scrollTop > 12);
    const size = new ResizeObserver(check);
    const watch = () => {
      size.disconnect();
      size.observe(box);
      for (const el of box.children) if (el !== ref.current) size.observe(el);
      check();
    };
    const nodes = new MutationObserver(watch);
    nodes.observe(box, { childList: true });
    box.addEventListener('scroll', check, { passive: true });
    watch();
    return () => {
      size.disconnect();
      nodes.disconnect();
      box.removeEventListener('scroll', check);
    };
  }, []);
  const go = () => {
    const box = ref.current?.parentElement;
    box?.scrollBy({ top: box.clientHeight * 0.7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <div ref={ref} className={cx('no-print pointer-events-none sticky bottom-0 z-10 col-span-full hidden h-0 items-end justify-end fit:flex', className)}>
      {more && (
        <button type="button" tabIndex={-1} aria-hidden title={t('Còn nội dung bên dưới')} onClick={go} className="pointer-events-auto mb-1 mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-control bg-surface text-primary shadow-md hover:bg-primary-soft">
          <CaretDown size={18} />
        </button>
      )}
    </div>
  );
}

/** Lớp dùng cho thẻ lấp đầy khung; nội dung quá dài (hình lớn) thì chỉ thẻ đó cuộn */
export const FILL_CARD = 'flex flex-col fit:min-h-0 fit:flex-1';
/** relative: phần tử đặt tuyệt đối trong công thức phải cuộn theo khung, nếu không cả trang bị cuộn thừa */
export const FILL_SCROLL = 'relative min-w-0 fit:min-h-0 fit:flex-1 fit:overflow-y-auto';

const itemId = (i: number) => `scroll-item-${i}`;
export const scrollToItem = (i: number) => document.getElementById(itemId(i))?.scrollIntoView({ block: 'start' });

/** Xem cả đề bằng cách cuộn: báo vị trí câu đang xem để dãy số câu sáng theo. */
export function ScrollItems({ count, onAt, children, before }: { count: number; onAt: (i: number) => void; children: (i: number) => ReactNode; before?: ReactNode }) {
  return (
    <div
      className={FILL_SCROLL}
      onScroll={(e) => {
        const box = e.currentTarget;
        const top = box.getBoundingClientRect().top + box.clientHeight * 0.3;
        const passed = [...box.querySelectorAll('[data-scroll-item]')].filter((el) => el.getBoundingClientRect().top <= top).length;
        const atEnd = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
        onAt(atEnd ? count - 1 : Math.max(0, passed - 1));
      }}
    >
      {before}
      {Array.from({ length: count }, (_, i) => (
        <div key={i} id={itemId(i)} data-scroll-item className={cx('scroll-mt-16 fit:scroll-mt-0', i > 0 && 'mt-4 border-t border-line pt-3')}>
          {children(i)}
        </div>
      ))}
      <ScrollMore />
    </div>
  );
}
