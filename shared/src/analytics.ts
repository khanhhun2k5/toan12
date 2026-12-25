// Phân tích kết quả học tập: hàm thuần, chạy ở trình duyệt để bộ lọc phản hồi ngay, không gọi lại máy chủ.
import { lastMonths } from './money';
import type { AssignmentKind, AssignmentStatus, Level, QuestionType } from './types';

export const TARGET_SCORE = 8;
/** Ít câu hơn mức này thì chưa đủ căn cứ để kết luận về một chủ đề */
export const MIN_EVIDENCE = 3;

export interface LearningAttempt {
  id: string;
  date: string;
  title: string;
  kind: AssignmentKind;
  score10: number;
  durationSec: number | null;
}
/** Kết quả các câu cùng bài, cùng dạng, cùng chủ đề, cùng dạng bài, cùng mức độ */
export interface LearningFact {
  attemptId: string;
  type: QuestionType;
  topic: string;
  subtopic: string;
  level: Level;
  earned: number;
  max: number;
  count: number;
  /** Số câu chưa đạt điểm tối đa */
  lost: number;
}
export interface LearningData {
  studentId: string;
  studentName: string;
  asOf: string;
  attempts: LearningAttempt[];
  facts: LearningFact[];
  homework: { assignedAt: string; dueAt: string | null; status: AssignmentStatus }[];
  sessions: { date: string; rating: number | null }[];
}
export interface LearningSlice {
  attempts: LearningAttempt[];
  facts: LearningFact[];
  homework: LearningData['homework'];
}

const DAY = 86_400_000;
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Cắt dữ liệu theo kỳ (days ngày gần nhất) và loại bài; prev là kỳ liền trước, dài bằng kỳ này. */
export function sliceLearning(d: LearningData, days: number, kind: AssignmentKind | 'all'): { cur: LearningSlice; prev: LearningSlice } {
  const end = Date.parse(d.asOf);
  const pick = (from: number, to: number): LearningSlice => {
    const inside = (iso: string) => {
      const t = Date.parse(iso);
      return t > from && t <= to;
    };
    const attempts = d.attempts.filter((a) => inside(a.date) && (kind === 'all' || a.kind === kind));
    const ids = new Set(attempts.map((a) => a.id));
    return { attempts, facts: d.facts.filter((f) => ids.has(f.attemptId)), homework: d.homework.filter((h) => inside(h.assignedAt)) };
  };
  return { cur: pick(end - days * DAY, end), prev: pick(end - 2 * days * DAY, end - days * DAY) };
}

export interface MonthSlice extends LearningSlice {
  sessions: LearningData['sessions'];
}
/** Cắt dữ liệu theo tháng YYYY-MM (giờ Việt Nam) để in báo cáo; prev là tháng liền trước, recent là tối đa 10 bài gần nhất tính tới hết tháng. */
export function monthLearning(d: LearningData, month: string): { cur: MonthSlice; prev: MonthSlice; recent: LearningAttempt[]; quarter: LearningAttempt[] } {
  const monthOf = (iso: string) => vnDay(Date.parse(iso)).slice(0, 7);
  const pick = (m: string): MonthSlice => {
    const attempts = d.attempts.filter((a) => monthOf(a.date) === m);
    const ids = new Set(attempts.map((a) => a.id));
    return { attempts, facts: d.facts.filter((f) => ids.has(f.attemptId)), homework: d.homework.filter((h) => monthOf(h.assignedAt) === m), sessions: d.sessions.filter((s) => s.date.startsWith(m)) };
  };
  return { cur: pick(month), prev: pick(lastMonths(month, 2)[0]!), recent: d.attempts.filter((a) => monthOf(a.date) <= month).slice(-10), quarter: d.attempts.filter((a) => monthOf(a.date) <= month && monthOf(a.date) >= lastMonths(month, 3)[0]!) };
}

export const averageScore = (s: LearningSlice): number | null => (s.attempts.length ? mean(s.attempts.map((a) => a.score10)) : null);

export interface ScoreSummary {
  count: number;
  mean: number;
  median: number;
  q1: number;
  q3: number;
  min: number;
  max: number;
  /** Khoảng biến thiên */
  range: number;
  /** Khoảng tứ phân vị */
  iqr: number;
  /** Độ lệch chuẩn của mẫu số liệu (chia cho n, như sách giáo khoa) */
  sd: number;
  /** Số bài đạt mục tiêu */
  passed: number;
}
/** Các số đặc trưng của mẫu điểm. Tứ phân vị tính như sách Toán: trung vị của nửa dưới và nửa trên. */
export function scoreSummary(scores: number[]): ScoreSummary | null {
  const n = scores.length;
  if (!n) return null;
  const s = [...scores].sort((a, b) => a - b);
  const mid = (a: number[]) => (a.length % 2 ? a[(a.length - 1) / 2]! : (a[a.length / 2 - 1]! + a[a.length / 2]!) / 2);
  const half = Math.floor(n / 2);
  const m = mean(s);
  const q1 = half ? mid(s.slice(0, half)) : s[0]!;
  const q3 = half ? mid(s.slice(n - half)) : s[0]!;
  return {
    count: n,
    mean: m,
    median: mid(s),
    q1,
    q3,
    min: s[0]!,
    max: s[n - 1]!,
    range: s[n - 1]! - s[0]!,
    iqr: q3 - q1,
    sd: Math.sqrt(mean(s.map((v) => (v - m) ** 2))),
    passed: s.filter((v) => v >= TARGET_SCORE).length,
  };
}

/** Tần số theo 10 nhóm [0;1), [1;2), ..., [9;10]; điểm 10 thuộc nhóm cuối. */
export function scoreBins(scores: number[]): number[] {
  const bins = new Array<number>(10).fill(0);
  for (const v of scores) bins[clamp(Math.floor(v), 0, 9)]!++;
  return bins;
}

/** Bài đã có kết cục (nộp đúng hạn, nộp trễ, quá hạn). Bài còn hạn chưa tính. */
export function onTimeRate(s: LearningSlice): { rate: number; onTime: number; late: number; missed: number; total: number } | null {
  const n = (k: AssignmentStatus) => s.homework.filter((h) => h.status === k).length;
  const onTime = n('submitted');
  const late = n('late');
  const missed = n('overdue');
  const total = onTime + late + missed;
  return total ? { rate: onTime / total, onTime, late, missed, total } : null;
}

export interface GapRow {
  label: string;
  count: number;
  lostCount: number;
  ratio: number;
  /** Điểm mất và tỉ trọng trong tổng điểm mất */
  lostPoints: number;
  share: number;
  enough: boolean;
}
/** Gộp theo chủ đề (hoặc dạng bài trong một chủ đề), mục mất nhiều điểm nhất lên đầu. */
export function learningGaps(facts: LearningFact[], topic?: string): GapRow[] {
  const acc = new Map<string, { earned: number; max: number; count: number; lost: number }>();
  for (const f of facts) {
    if (topic !== undefined && f.topic !== topic) continue;
    const key = topic === undefined ? f.topic : f.subtopic;
    const a = acc.get(key) ?? { earned: 0, max: 0, count: 0, lost: 0 };
    a.earned += f.earned;
    a.max += f.max;
    a.count += f.count;
    a.lost += f.lost;
    acc.set(key, a);
  }
  const rows = [...acc].filter(([, a]) => a.max > 0);
  const total = rows.reduce((s, [, a]) => s + a.max - a.earned, 0);
  return rows
    .map(([label, a]) => ({
      label,
      count: a.count,
      lostCount: a.lost,
      ratio: a.earned / a.max,
      lostPoints: a.max - a.earned,
      share: total > 0 ? (a.max - a.earned) / total : 0,
      enough: a.count >= MIN_EVIDENCE,
    }))
    .sort((x, y) => y.lostPoints - x.lostPoints || x.label.localeCompare(y.label));
}

/** Chủ đề nên ôn trước: dưới mục tiêu, đủ câu để tin, mất nhiều điểm nhất. */
export const focusTopic = (gaps: GapRow[]): GapRow | null => gaps.find((g) => g.enough && g.ratio * 10 < TARGET_SCORE) ?? null;

export interface SkillCell {
  type: QuestionType;
  level: Level;
  count: number;
  ratio: number | null;
}
export function skillGrid(facts: LearningFact[]): SkillCell[] {
  const out: SkillCell[] = [];
  for (const type of ['mcq', 'tf', 'short'] as QuestionType[])
    for (const level of [1, 2, 3, 4] as Level[]) {
      const f = facts.filter((x) => x.type === type && x.level === level);
      const max = f.reduce((s, x) => s + x.max, 0);
      out.push({ type, level, count: f.reduce((s, x) => s + x.count, 0), ratio: max > 0 ? f.reduce((s, x) => s + x.earned, 0) / max : null });
    }
  return out;
}

export interface Trend {
  /** Đường xu hướng tại từng bài trong cửa sổ, tính từ bài thứ `from` */
  from: number;
  fitted: number[];
  /** Chỉ kết luận tăng/giảm khi độ dốc rõ hơn hẳn dao động giữa các bài */
  direction: 'up' | 'down' | 'flat';
}
/** Phân vị t hai phía 80% theo bậc tự do 1..10, lớn hơn thì dùng 1,34 */
const T80 = [3.08, 1.89, 1.64, 1.53, 1.48, 1.44, 1.41, 1.4, 1.38, 1.37];

/** Hồi quy tuyến tính trên tối đa 12 bài gần nhất. Dưới 5 bài thì chưa kết luận. */
export function scoreTrend(scores: number[]): Trend | null {
  const from = Math.max(0, scores.length - 12);
  const y = scores.slice(from);
  const n = y.length;
  if (n < 5) return null;
  const mx = (n - 1) / 2;
  const my = mean(y);
  let sxx = 0;
  let sxy = 0;
  y.forEach((v, i) => {
    sxx += (i - mx) ** 2;
    sxy += (i - mx) * (v - my);
  });
  const b = sxy / sxx;
  const at = (i: number) => my + b * (i - mx);
  const sse = y.reduce((s, v, i) => s + (v - at(i)) ** 2, 0);
  const sd = Math.sqrt(sse / (n - 2));
  const se = sd / Math.sqrt(sxx);
  const t = T80[n - 3] ?? 1.34;
  const change = b * (n - 1);
  const clear = Math.abs(change) >= 0.5 && Math.abs(b) > t * se;
  return {
    from,
    fitted: y.map((_, i) => clamp(at(i), 0, 10)),
    direction: !clear ? 'flat' : change > 0 ? 'up' : 'down',
  };
}

export interface DayCell {
  /** YYYY-MM-DD giờ Việt Nam */
  date: string;
  attempts: number;
  sessions: number;
  future: boolean;
}
const vnDay = (t: number) => new Date(t + 7 * 3_600_000).toISOString().slice(0, 10);

/** Lịch học: mỗi phần tử là một tuần, từ Thứ hai tới Chủ nhật, tuần hiện tại ở cuối. */
export function studyCalendar(d: LearningData, weeks: number): DayCell[][] {
  const today = vnDay(Date.parse(d.asOf));
  const base = Date.parse(today + 'T00:00:00Z');
  const monday = base - ((new Date(base).getUTCDay() + 6) % 7) * DAY;
  const count = (list: string[]) => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());
  const att = count(d.attempts.map((a) => vnDay(Date.parse(a.date))));
  const ses = count(d.sessions.map((s) => s.date));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday + ((w - weeks + 1) * 7 + i) * DAY).toISOString().slice(0, 10);
      return { date, attempts: att.get(date) ?? 0, sessions: ses.get(date) ?? 0, future: date > today };
    }),
  );
}

// ---------- Cảnh báo cho gia sư ----------
export interface ClassRow {
  studentId: string;
  studentName: string;
  /** Điểm các bài trong 90 ngày gần nhất, cũ trước mới sau, tối đa 10 bài */
  scores: number[];
  overdue: number;
  pending: number;
  lastSubmittedAt: string | null;
  weakTopic: { topic: string; ratio: number } | null;
}
export type Alert = 'overdue' | 'falling' | 'low' | 'idle';

/** Dấu hiệu cần để ý, xếp theo mức gấp. */
export function studentAlerts(r: ClassRow, now = Date.now()): Alert[] {
  const out: Alert[] = [];
  if (r.overdue > 0) out.push('overdue');
  if (r.scores.length >= 6 && mean(r.scores.slice(-3)) <= mean(r.scores.slice(-6, -3)) - 1) out.push('falling');
  if (r.scores.length >= 3 && mean(r.scores.slice(-3)) < 5) out.push('low');
  if (r.lastSubmittedAt && now - Date.parse(r.lastSubmittedAt) > 14 * DAY) out.push('idle');
  return out;
}
