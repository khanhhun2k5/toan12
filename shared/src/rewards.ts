// Cơ chế khích lệ: điểm kinh nghiệm (XP), cấp độ, chuỗi nộp đúng hạn, huy hiệu.
// Tính hoàn toàn từ lịch sử bài làm nên không cần bảng riêng, không lệch dữ liệu.
import type { AssignmentKind, BadgeId, QuestionType } from './types';

export interface BadgeDef {
  id: BadgeId;
  name: string;
  description: string;
  icon: string; // tên icon Phosphor ở frontend
}

export const BADGES: Record<BadgeId, BadgeDef> = {
  first_submit: { id: 'first_submit', name: 'Khởi động', description: 'Nộp bài đầu tiên', icon: 'Flag' },
  perfect_10: { id: 'perfect_10', name: 'Điểm 10', description: 'Đạt 10 điểm một bài', icon: 'Crown' },
  streak_3: { id: 'streak_3', name: 'Chăm chỉ', description: '3 bài về nhà liên tiếp nộp đúng hạn', icon: 'Fire' },
  streak_7: { id: 'streak_7', name: 'Bền bỉ', description: '7 bài về nhà liên tiếp nộp đúng hạn', icon: 'Lightning' },
  ten_homeworks: { id: 'ten_homeworks', name: 'Mười bài', description: 'Hoàn thành 10 bài về nhà', icon: 'Books' },
  early_bird: { id: 'early_bird', name: 'Nộp sớm', description: 'Nộp trước hạn ít nhất 24 giờ', icon: 'Bird' },
  comeback: { id: 'comeback', name: 'Bứt phá', description: 'Tăng từ 2 điểm trở lên so với bài trước', icon: 'TrendUp' },
  tf_master: { id: 'tf_master', name: 'Đúng sai chuẩn', description: 'Đúng trọn vẹn 5 câu Đúng/Sai', icon: 'CheckSquare' },
  short_sniper: { id: 'short_sniper', name: 'Bắn tỉa', description: 'Đúng 5 câu trả lời ngắn', icon: 'Target' },
};

/** Dữ liệu tối thiểu của một lần nộp để tính phần thưởng. Sắp xếp theo submittedAt tăng dần. */
export interface SubmissionFact {
  attemptId: string;
  kind: AssignmentKind;
  submittedAt: string; // ISO
  dueAt: string | null;
  score10: number;
  /** số câu đúng hoàn toàn theo dạng */
  correctByType: Partial<Record<QuestionType, number>>;
}

export function xpFor(f: SubmissionFact): number {
  // 10 XP mỗi điểm, +20 nếu đúng hạn bài về nhà, +30 nếu điểm 10
  let xp = Math.round(f.score10 * 10);
  if (f.kind === 'homework' && isOnTime(f)) xp += 20;
  if (f.score10 >= 10) xp += 30;
  return xp;
}

export function isOnTime(f: Pick<SubmissionFact, 'submittedAt' | 'dueAt'>): boolean {
  return !f.dueAt || Date.parse(f.submittedAt) <= Date.parse(f.dueAt);
}

/** Cấp độ: cần 100, 150, 200, ... XP cho mỗi cấp tiếp theo. */
export function levelFromXp(xp: number): { level: number; xpToNext: number } {
  let level = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level++;
    need += 50;
  }
  return { level, xpToNext: need - rest };
}

export interface RewardState {
  xp: number;
  level: number;
  xpToNext: number;
  streak: number;
  badges: { id: BadgeId; earnedAt: string; attemptId: string }[];
}

/** Duyệt lịch sử theo thứ tự thời gian, trả về trạng thái + huy hiệu kèm thời điểm đạt. */
export function computeRewards(facts: SubmissionFact[]): RewardState {
  const sorted = [...facts].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
  const earned = new Map<BadgeId, { earnedAt: string; attemptId: string }>();
  const give = (id: BadgeId, f: SubmissionFact) => {
    if (!earned.has(id)) earned.set(id, { earnedAt: f.submittedAt, attemptId: f.attemptId });
  };
  let xp = 0;
  let streak = 0;
  let homeworkDone = 0;
  let tfFull = 0;
  let shortOk = 0;
  let prevScore: number | null = null;

  for (const f of sorted) {
    xp += xpFor(f);
    give('first_submit', f);
    if (f.score10 >= 10) give('perfect_10', f);
    if (f.kind === 'homework') {
      homeworkDone++;
      if (isOnTime(f)) streak++;
      else streak = 0;
      if (streak >= 3) give('streak_3', f);
      if (streak >= 7) give('streak_7', f);
      if (homeworkDone >= 10) give('ten_homeworks', f);
      if (f.dueAt && Date.parse(f.dueAt) - Date.parse(f.submittedAt) >= 24 * 3600 * 1000) give('early_bird', f);
    }
    if (prevScore !== null && f.score10 - prevScore >= 2) give('comeback', f);
    prevScore = f.score10;
    tfFull += f.correctByType.tf ?? 0;
    shortOk += f.correctByType.short ?? 0;
    if (tfFull >= 5) give('tf_master', f);
    if (shortOk >= 5) give('short_sniper', f);
  }
  const { level, xpToNext } = levelFromXp(xp);
  return {
    xp,
    level,
    xpToNext,
    streak,
    badges: [...earned].map(([id, v]) => ({ id, ...v })),
  };
}

/** Lời khích lệ theo điểm (thang 10) — hiển thị sau khi nộp bài. */
export function encouragement(score10: number): string {
  if (score10 >= 10) return 'Tuyệt đối! Em làm đúng tất cả.';
  if (score10 >= 8.5) return 'Xuất sắc! Chỉ còn một chút nữa là trọn điểm.';
  if (score10 >= 7) return 'Làm tốt lắm! Xem lại vài câu sai là em sẽ tiến bộ nhanh.';
  if (score10 >= 5) return 'Em đã nắm được phần cơ bản. Cùng xem lời giải để vững hơn nhé.';
  return 'Không sao cả, mỗi lần sai là một lần học. Đọc lời giải rồi thử lại nhé!';
}
