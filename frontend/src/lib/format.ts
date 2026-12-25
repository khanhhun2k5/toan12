import { locale, t } from '@toan12/shared';
// Định dạng ngày giờ, điểm, thời gian theo giờ Việt Nam.
const TZ = 'Asia/Ho_Chi_Minh';

const tf = new Intl.DateTimeFormat(locale(), { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const df = new Intl.DateTimeFormat(locale(), { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const dfLong = new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

/** Mọi mốc thời gian đều viết: ngày/tháng/năm giờ:phút (24 giờ), vd 25/12/2026 19:30 */
export const fmtDateTime = (iso: string | null | undefined) => (iso ? `${df.format(new Date(iso))} ${tf.format(new Date(iso))}` : '');
export const fmtDate = (iso: string | null | undefined) => (iso ? df.format(new Date(iso)) : '');
/** Ngày YYYY-MM-DD -> "Thứ Ba, 25/11/2026" */
export const fmtDayLong = (ymd: string) => dfLong.format(new Date(ymd + 'T12:00:00+07:00'));
/** Ngày YYYY-MM-DD -> dd/MM/yyyy */
export const fmtYmd = (ymd: string) => ymd.split('-').reverse().join('/');

/** Điểm thang 10: 7,5 / 10 / 6,25 (tối đa 2 chữ số thập phân) */
export function fmtScore(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '';
  return n.toLocaleString(locale(), { maximumFractionDigits: digits });
}
export const fmtPct = (r: number) => Math.round(r * 100) + '%';

export function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? t('{0} phút {1} giây', m, s) : t('{0} giây', s);
}
/** mm:ss hoặc h:mm:ss */
export function fmtClock(totalSec: number): string {
  const t = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

export function greeting(d = new Date()): string {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(d)) % 24;
  if (h < 11) return t('Chào buổi sáng');
  if (h < 14) return t('Chào buổi trưa');
  if (h < 18) return t('Chào buổi chiều');
  return t('Chào buổi tối');
}

/** Tên gọi ngắn: từ cuối của họ tên ("Họ Đệm Tên" -> "Tên") */
export function firstName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] ?? name;
}

/** ISO UTC -> giá trị của ô chọn ngày giờ "YYYY-MM-DDTHH:MM", theo giờ Việt Nam */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  return new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 16);
}
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(v + ':00+07:00');
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Khoảng còn lại tới một thời điểm: "còn 20 giờ", "còn 3 ngày" */
export function leftText(iso: string): string {
  const h = (Date.parse(iso) - Date.now()) / 3_600_000;
  return h < 1 ? t('còn {0} phút', Math.max(1, Math.round(h * 60))) : h < 48 ? t('còn {0} giờ', Math.floor(h)) : t('còn {0} ngày', Math.floor(h / 24));
}

/** Hạn nộp luôn ghi rõ ngày giờ, kèm khoảng còn lại */
export function dueText(iso: string | null): string {
  if (!iso) return t('Không có hạn');
  const ms = Date.parse(iso) - Date.now();
  if (ms < 0) return t('Quá hạn ') + fmtDateTime(iso);
  return t('Hạn {0} ({1})', fmtDateTime(iso), leftText(iso));
}
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const t = y * 12 + (m - 1) + delta;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
