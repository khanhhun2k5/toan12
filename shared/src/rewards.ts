// Cơ chế khích lệ: điểm kinh nghiệm (XP), cấp độ, chuỗi nộp đúng hạn, huy hiệu.
// Tính hoàn toàn từ lịch sử bài làm nên không cần bảng riêng, không lệch dữ liệu.
import type { AssignmentKind, BadgeFamilyId, BadgeId, QuestionType } from './types';

/** Bậc của thành tựu: bậc càng cao thì huy chương và màn chúc mừng càng lớn */
export type BadgeTier = 1 | 2 | 3 | 4 | 5;
export const TIER_LABELS: Record<BadgeTier, string> = { 1: 'Đồng', 2: 'Bạc', 3: 'Vàng', 4: 'Bạch kim', 5: 'Huyền thoại' };

export interface BadgeDef {
  id: BadgeId;
  family: BadgeFamilyId;
  tier: BadgeTier;
  /** Đạt khi số đo của nhóm từ mức này trở lên */
  goal: number;
  name: string;
  description: string;
}
export interface BadgeFamily {
  id: BadgeFamilyId;
  name: string;
  /** Đơn vị của số đo, vd: "bài đã nộp" */
  unit: string;
  icon: string; // tên icon trong components/icons.tsx
  /** Từ dễ tới khó */
  badges: BadgeDef[];
}

const family = (id: BadgeFamilyId, name: string, unit: string, icon: string, steps: [BadgeId, number, BadgeTier, string, string][]): BadgeFamily => ({
  id,
  name,
  unit,
  icon,
  badges: steps.map(([bid, goal, tier, n, description]) => ({ id: bid, family: id, tier, goal, name: n, description })),
});

/** Mỗi nhóm một số đo tăng dần; thêm thành tựu mới chỉ cần thêm một mốc ở đây và một BadgeId. */
export const BADGE_FAMILIES: BadgeFamily[] = [
  family('submit', 'Nộp bài', 'bài đã nộp', 'Flag', [
    ['first_submit', 1, 1, 'Khởi động', 'Nộp bài đầu tiên'],
    ['ten_homeworks', 10, 2, 'Mười bài', 'Nộp 10 bài'],
    ['submit_25', 25, 3, 'Đều tay', 'Nộp 25 bài'],
    ['submit_50', 50, 4, 'Dày công', 'Nộp 50 bài'],
    ['submit_100', 100, 5, 'Trăm bài', 'Nộp 100 bài'],
  ]),
  family('streak', 'Đúng hạn', 'bài đúng hạn liền nhau', 'Fire', [
    ['streak_3', 3, 1, 'Chăm chỉ', '3 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_7', 7, 2, 'Bền bỉ', '7 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_15', 15, 3, 'Kỷ luật', '15 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_30', 30, 4, 'Vững như núi', '30 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_50', 50, 5, 'Không lỡ hẹn', '50 bài về nhà liên tiếp nộp đúng hạn'],
  ]),
  family('early', 'Nộp sớm', 'bài nộp sớm', 'Bird', [
    ['early_bird', 1, 1, 'Nộp sớm', 'Nộp trước hạn ít nhất 24 giờ'],
    ['early_5', 5, 2, 'Chủ động', '5 bài nộp trước hạn ít nhất 24 giờ'],
    ['early_20', 20, 3, 'Đi trước', '20 bài nộp trước hạn ít nhất 24 giờ'],
    ['early_50', 50, 4, 'Luôn sẵn sàng', '50 bài nộp trước hạn ít nhất 24 giờ'],
  ]),
  family('perfect', 'Điểm 10', 'bài điểm 10', 'Crown', [
    ['perfect_10', 1, 2, 'Điểm 10', 'Đạt 10 điểm một bài'],
    ['perfect_x3', 3, 3, 'Ba điểm 10', 'Có 3 bài đạt 10 điểm'],
    ['perfect_x10', 10, 4, 'Mười điểm 10', 'Có 10 bài đạt 10 điểm'],
    ['perfect_x25', 25, 5, 'Tuyệt đối', 'Có 25 bài đạt 10 điểm'],
  ]),
  family('form', 'Phong độ', 'bài từ 8 điểm liền nhau', 'Star', [
    ['form_3', 3, 2, 'Phong độ tốt', '3 bài liên tiếp từ 8 điểm'],
    ['form_5', 5, 3, 'Phong độ cao', '5 bài liên tiếp từ 8 điểm'],
    ['form_10', 10, 4, 'Phong độ đỉnh', '10 bài liên tiếp từ 8 điểm'],
    ['form_20', 20, 5, 'Bất bại', '20 bài liên tiếp từ 8 điểm'],
  ]),
  family('comeback', 'Bứt phá', 'điểm tăng', 'TrendUp', [
    ['comeback', 2, 1, 'Bứt phá', 'Tăng từ 2 điểm trở lên so với bài trước'],
    ['comeback_3', 3, 2, 'Nhảy vọt', 'Tăng từ 3 điểm trở lên so với bài trước'],
    ['comeback_5', 5, 3, 'Lội ngược dòng', 'Tăng từ 5 điểm trở lên so với bài trước'],
  ]),
  family('mcq', 'Trắc nghiệm', 'câu đúng', 'ListChecks', [
    ['mcq_50', 50, 1, 'Chọn chuẩn', 'Đúng 50 câu trắc nghiệm'],
    ['mcq_200', 200, 2, 'Mắt tinh', 'Đúng 200 câu trắc nghiệm'],
    ['mcq_500', 500, 3, 'Tay nhanh', 'Đúng 500 câu trắc nghiệm'],
    ['mcq_1000', 1000, 4, 'Nghìn câu đúng', 'Đúng 1000 câu trắc nghiệm'],
  ]),
  family('tf', 'Đúng/Sai', 'câu trọn vẹn', 'CheckSquare', [
    ['tf_master', 5, 1, 'Đúng sai chuẩn', 'Đúng trọn vẹn 5 câu Đúng/Sai'],
    ['tf_25', 25, 2, 'Phân biệt giỏi', 'Đúng trọn vẹn 25 câu Đúng/Sai'],
    ['tf_100', 100, 3, 'Không thể đánh lừa', 'Đúng trọn vẹn 100 câu Đúng/Sai'],
    ['tf_250', 250, 4, 'Thẩm phán', 'Đúng trọn vẹn 250 câu Đúng/Sai'],
  ]),
  family('short', 'Trả lời ngắn', 'câu đúng', 'Target', [
    ['short_sniper', 5, 1, 'Bắn tỉa', 'Đúng 5 câu trả lời ngắn'],
    ['short_25', 25, 2, 'Tính chắc', 'Đúng 25 câu trả lời ngắn'],
    ['short_100', 100, 3, 'Tính như máy', 'Đúng 100 câu trả lời ngắn'],
    ['short_250', 250, 4, 'Bậc thầy đáp số', 'Đúng 250 câu trả lời ngắn'],
  ]),
  family('level', 'Cấp độ', 'cấp', 'Lightning', [
    ['level_5', 5, 2, 'Cấp 5', 'Lên cấp 5'],
    ['level_10', 10, 3, 'Cấp 10', 'Lên cấp 10'],
    ['level_20', 20, 4, 'Cấp 20', 'Lên cấp 20'],
    ['level_30', 30, 5, 'Cấp 30', 'Lên cấp 30'],
  ]),
];
export const BADGES = Object.fromEntries(BADGE_FAMILIES.flatMap((f) => f.badges.map((b) => [b.id, b]))) as Record<BadgeId, BadgeDef>;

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
  /** Số đo tốt nhất từ trước tới nay của từng nhóm thành tựu */
  best: Record<BadgeFamilyId, number>;
}

/** Duyệt lịch sử theo thứ tự thời gian, trả về trạng thái + huy hiệu kèm thời điểm đạt. */
export function computeRewards(facts: SubmissionFact[]): RewardState {
  const sorted = [...facts].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
  const best = Object.fromEntries(BADGE_FAMILIES.map((f) => [f.id, 0])) as Record<BadgeFamilyId, number>;
  const badges: RewardState['badges'] = [];
  const got = new Set<BadgeId>();
  let xp = 0;
  let streak = 0;
  let form = 0;
  let prevScore: number | null = null;

  for (const f of sorted) {
    xp += xpFor(f);
    best.submit++;
    if (f.kind === 'homework') {
      streak = isOnTime(f) ? streak + 1 : 0;
      best.streak = Math.max(best.streak, streak);
      if (f.dueAt && Date.parse(f.dueAt) - Date.parse(f.submittedAt) >= 24 * 3600 * 1000) best.early++;
    }
    if (f.score10 >= 10) best.perfect++;
    form = f.score10 >= 8 ? form + 1 : 0;
    best.form = Math.max(best.form, form);
    // Làm tròn để sai số số thực không làm hụt mốc (vd 7,2 - 5,2)
    if (prevScore !== null) best.comeback = Math.max(best.comeback, Math.round((f.score10 - prevScore) * 100) / 100);
    prevScore = f.score10;
    best.mcq += f.correctByType.mcq ?? 0;
    best.tf += f.correctByType.tf ?? 0;
    best.short += f.correctByType.short ?? 0;
    best.level = levelFromXp(xp).level;
    for (const fam of BADGE_FAMILIES)
      for (const b of fam.badges)
        if (!got.has(b.id) && best[fam.id] >= b.goal) {
          got.add(b.id);
          badges.push({ id: b.id, earnedAt: f.submittedAt, attemptId: f.attemptId });
        }
  }
  const { level, xpToNext } = levelFromXp(xp);
  return { xp, level, xpToNext, streak, badges, best };
}

/** Lời khích lệ theo điểm (thang 10) — hiển thị sau khi nộp bài. */
export function encouragement(score10: number): string {
  if (score10 >= 10) return 'Tuyệt đối! Em làm đúng tất cả.';
  if (score10 >= 8.5) return 'Xuất sắc! Chỉ còn một chút nữa là trọn điểm.';
  if (score10 >= 7) return 'Làm tốt lắm! Xem lại vài câu sai là em sẽ tiến bộ nhanh.';
  if (score10 >= 5) return 'Em đã nắm được phần cơ bản. Cùng xem lời giải để vững hơn nhé.';
  return 'Không sao cả, mỗi lần sai là một lần học. Đọc lời giải rồi thử lại nhé!';
}
