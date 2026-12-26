// Lịch dạy cố định hằng tuần của gia sư. Thứ đánh số 1 (Thứ hai) đến 7 (Chủ nhật).

import { t } from './i18n';

export interface TeachingDay {
  day: number;
  /** Giờ bắt đầu HH:MM (24 giờ), null = chưa định giờ */
  time: string | null;
}

export const DEFAULT_TEACHING_DAYS: TeachingDay[] = [
  { day: 1, time: null },
  { day: 4, time: null },
];

export const WEEKDAYS_SHORT = [t('T2'), t('T3'), t('T4'), t('T5'), t('T6'), t('T7'), t('CN')];
export const WEEKDAYS = [t('Thứ Hai'), t('Thứ Ba'), t('Thứ Tư'), t('Thứ Năm'), t('Thứ Sáu'), t('Thứ Bảy'), t('Chủ Nhật')];
/** Ngày còn được nhắc "chưa ghi": đủ để bắt buổi quên, không báo nhầm các tháng cũ trước khi có lịch */
const REMIND_DAYS = 14;

/** Thứ của ngày YYYY-MM-DD: 1 (Thứ hai) đến 7 (Chủ nhật) */
export const weekdayOf = (ymd: string): number => new Date(ymd + 'T00:00:00Z').getUTCDay() || 7;

export function addDays(ymd: string, n: number): string {
  const d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Các tuần của tháng YYYY-MM, bắt đầu từ Thứ hai; ô ngoài tháng là null */
export function weeksOf(month: string): (string | null)[][] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<null>(weekdayOf(`${month}-01`) - 1).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export const teachingOn = (days: TeachingDay[], ymd: string): TeachingDay | undefined => days.find((d) => d.day === weekdayOf(ymd));

/** Ngày dạy gần nhất kể từ `from` (tính cả `from`), đi tới (step 1) hoặc lùi (step -1). Không có lịch thì null. */
export function nearestTeachingDate(days: TeachingDay[], from: string, step: 1 | -1 = 1): string | null {
  for (let i = 0; i < 7; i++) {
    const d = addDays(from, i * step);
    if (teachingOn(days, d)) return d;
  }
  return null;
}

/** Ngày trong lịch cố định chưa có buổi nào: 'missing' = đã qua mà chưa ghi, 'planned' = hôm nay hoặc sắp tới */
export function planOf(days: TeachingDay[], busy: ReadonlySet<string>, ymd: string, today: string): 'missing' | 'planned' | null {
  if (busy.has(ymd) || !teachingOn(days, ymd)) return null;
  if (ymd >= today) return 'planned';
  return ymd >= addDays(today, -REMIND_DAYS) ? 'missing' : null;
}

/** Giờ học quen của một em: buổi gần nhất cùng thứ (tính tới `date`), không có thì buổi gần nhất bất kỳ. */
export function usualSlot(sessions: { studentId: string; date: string; startTime: string | null; durationMin: number }[], studentId: string, date: string): { startTime: string; durationMin: number } | null {
  const past = sessions.filter((s) => s.studentId === studentId && s.startTime && s.date <= date).sort((a, b) => b.date.localeCompare(a.date));
  const s = past.find((x) => weekdayOf(x.date) === weekdayOf(date)) ?? past[0];
  return s ? { startTime: s.startTime!, durationMin: s.durationMin } : null;
}

/** Kiểm tra dữ liệu lịch cố định; trả về bản đã xếp theo thứ, hoặc null nếu sai. */
export function parseTeachingDays(x: unknown): TeachingDay[] | null {
  if (!Array.isArray(x) || x.length > 7) return null;
  const out = new Map<number, TeachingDay>();
  for (const r of x as unknown[]) {
    if (!r || typeof r !== 'object') return null;
    const { day, time = null } = r as Record<string, unknown>;
    if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > 7 || out.has(day)) return null;
    if (time !== null && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return null;
    out.set(day, { day, time });
  }
  return [...out.values()].sort((a, b) => a.day - b.day);
}
