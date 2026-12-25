// Lương / học phí theo buổi và các tiện ích ngày tháng (giờ Việt Nam, UTC+7).

import { getLang, locale } from './i18n';

export const DEFAULT_FEE_PER_SESSION = 200_000;

export function formatVnd(n: number): string {
  return new Intl.NumberFormat(locale()).format(Math.round(n)) + 'đ';
}

export function monthlyAmount(sessionsDone: number, feePerSession = DEFAULT_FEE_PER_SESSION): number {
  return Math.max(0, sessionsDone) * feePerSession;
}

const VN_OFFSET_MS = 7 * 3600 * 1000;

/** YYYY-MM-DD theo giờ Việt Nam. */
export function vnDate(d: Date = new Date()): string {
  return new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** YYYY-MM theo giờ Việt Nam. */
export function vnMonth(d: Date = new Date()): string {
  return vnDate(d).slice(0, 7);
}

export function isMonth(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function isDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-11" -> "Tháng 11/2026" hoặc "November 2026"; `inline` là dạng viết giữa câu */
export function monthLabel(month: string, inline = false): string {
  const [y, m] = month.split('-');
  if (getLang() === 'en') return `${MONTHS_EN[Number(m) - 1]} ${y}`;
  return `${inline ? 'tháng' : 'Tháng'} ${Number(m)}/${y}`;
}

/** 11 -> "T11" hoặc "Nov" */
export const monthShort = (m: number): string => (getLang() === 'en' ? MONTHS_EN[m - 1]!.slice(0, 3) : `T${m}`);

/** Danh sách n tháng gần nhất kết thúc ở `end` (bao gồm), tăng dần. */
export function lastMonths(end: string, n: number): string[] {
  const [y, m] = end.split('-').map(Number) as [number, number];
  const out: string[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const total = y * 12 + (m - 1) - k;
    out.push(`${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`);
  }
  return out;
}
