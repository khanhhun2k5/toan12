// Cơ chế khích lệ: điểm kinh nghiệm (XP), cấp độ, chuỗi nộp đúng hạn, huy hiệu.
// Tính hoàn toàn từ lịch sử bài làm nên không cần bảng riêng, không lệch dữ liệu.
import { vnDate } from './money';
import type { AssignmentKind, BadgeFamilyId, BadgeId, Level, QuestionType } from './types';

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
/** Loại thành tựu, để lọc khi xem tất cả */
export type BadgeGroup = 'effort' | 'score' | 'knowledge' | 'leap';
export const GROUP_LABELS: Record<BadgeGroup, string> = { effort: 'Chăm chỉ', score: 'Điểm số', knowledge: 'Kiến thức', leap: 'Bứt phá' };

export interface BadgeFamily {
  id: BadgeFamilyId;
  name: string;
  /** Đơn vị của số đo, vd: "bài đã nộp" */
  unit: string;
  icon: string; // tên icon trong components/icons.tsx
  group: BadgeGroup;
  /** Từ dễ tới khó */
  badges: BadgeDef[];
}

const family = (group: BadgeGroup, id: BadgeFamilyId, name: string, unit: string, icon: string, steps: [BadgeId, number, BadgeTier, string, string][]): BadgeFamily => ({
  id,
  name,
  unit,
  icon,
  group,
  badges: steps.map(([bid, goal, tier, n, description]) => ({ id: bid, family: id, tier, goal, name: n, description })),
});

/**
 * Mỗi nhóm một số đo tăng dần, đo ở computeRewards. Thêm thành tựu chỉ cần thêm một mốc ở đây.
 * Nhóm collect đếm chính số thành tựu đã đạt nên luôn đứng cuối.
 */
export const BADGE_FAMILIES: BadgeFamily[] = [
  family('effort', 'submit', 'Nộp bài', 'bài đã nộp', 'Flag', [
    ['first_submit', 1, 1, 'Khởi động', 'Nộp bài đầu tiên'],
    ['ten_homeworks', 10, 2, 'Mười bài', 'Nộp 10 bài'],
    ['submit_25', 25, 3, 'Đều tay', 'Nộp 25 bài'],
    ['submit_50', 50, 4, 'Dày công', 'Nộp 50 bài'],
    ['submit_100', 100, 5, 'Trăm bài', 'Nộp 100 bài'],
    ['submit_200', 200, 5, 'Hai trăm bài', 'Nộp 200 bài'],
  ]),
  family('effort', 'streak', 'Đúng hạn', 'bài đúng hạn liền nhau', 'Fire', [
    ['streak_3', 3, 1, 'Chăm chỉ', '3 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_7', 7, 2, 'Bền bỉ', '7 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_15', 15, 3, 'Kỷ luật', '15 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_30', 30, 4, 'Vững như núi', '30 bài về nhà liên tiếp nộp đúng hạn'],
    ['streak_50', 50, 5, 'Không lỡ hẹn', '50 bài về nhà liên tiếp nộp đúng hạn'],
  ]),
  family('effort', 'ontime', 'Giữ lời', 'bài đúng hạn', 'Clock', [
    ['ontime_10', 10, 1, 'Giữ lời', 'Có 10 bài về nhà nộp đúng hạn'],
    ['ontime_30', 30, 2, 'Đáng tin', 'Có 30 bài về nhà nộp đúng hạn'],
    ['ontime_60', 60, 3, 'Chuẩn giờ', 'Có 60 bài về nhà nộp đúng hạn'],
    ['ontime_120', 120, 4, 'Đồng hồ sống', 'Có 120 bài về nhà nộp đúng hạn'],
  ]),
  family('effort', 'early', 'Nộp sớm', 'bài nộp sớm', 'Hourglass', [
    ['early_bird', 1, 1, 'Nộp sớm', 'Nộp trước hạn ít nhất 24 giờ'],
    ['early_5', 5, 2, 'Chủ động', '5 bài nộp trước hạn ít nhất 24 giờ'],
    ['early_20', 20, 3, 'Đi trước', '20 bài nộp trước hạn ít nhất 24 giờ'],
    ['early_50', 50, 4, 'Luôn sẵn sàng', '50 bài nộp trước hạn ít nhất 24 giờ'],
    ['early_100', 100, 5, 'Vượt thời gian', '100 bài nộp trước hạn ít nhất 24 giờ'],
  ]),
  family('effort', 'days', 'Ngày học', 'ngày có nộp bài', 'CalendarCheck', [
    ['days_5', 5, 1, 'Năm ngày', 'Nộp bài vào 5 ngày khác nhau'],
    ['days_15', 15, 2, 'Thành nếp', 'Nộp bài vào 15 ngày khác nhau'],
    ['days_40', 40, 3, 'Quen tay', 'Nộp bài vào 40 ngày khác nhau'],
    ['days_80', 80, 4, 'Tích tiểu thành đại', 'Nộp bài vào 80 ngày khác nhau'],
    ['days_150', 150, 5, 'Trường kỳ', 'Nộp bài vào 150 ngày khác nhau'],
  ]),
  family('effort', 'weeks', 'Tuần liền', 'tuần liền có nộp bài', 'Stairs', [
    ['weeks_2', 2, 1, 'Hai tuần liền', '2 tuần liên tiếp có nộp bài'],
    ['weeks_4', 4, 2, 'Trọn bốn tuần', '4 tuần liên tiếp có nộp bài'],
    ['weeks_8', 8, 3, 'Không nghỉ tuần nào', '8 tuần liên tiếp có nộp bài'],
    ['weeks_16', 16, 4, 'Trọn học kỳ', '16 tuần liên tiếp có nộp bài'],
    ['weeks_30', 30, 5, 'Đường dài', '30 tuần liên tiếp có nộp bài'],
  ]),
  family('effort', 'months', 'Tháng học', 'tháng có nộp bài', 'CalendarBlank', [
    ['months_2', 2, 1, 'Hai tháng', 'Có 2 tháng nộp bài'],
    ['months_4', 4, 2, 'Bốn tháng', 'Có 4 tháng nộp bài'],
    ['months_6', 6, 3, 'Nửa năm', 'Có 6 tháng nộp bài'],
    ['months_9', 9, 4, 'Trọn năm học', 'Có 9 tháng nộp bài'],
    ['months_12', 12, 5, 'Đủ mười hai tháng', 'Có 12 tháng nộp bài'],
  ]),
  family('effort', 'busyweek', 'Tuần chăm', 'tuần học từ 3 ngày', 'CalendarStats', [
    ['busyweek_1', 1, 1, 'Tuần chăm', 'Có 1 tuần nộp bài từ 3 ngày trở lên'],
    ['busyweek_4', 4, 2, 'Bốn tuần chăm', 'Có 4 tuần nộp bài từ 3 ngày trở lên'],
    ['busyweek_10', 10, 3, 'Mười tuần chăm', 'Có 10 tuần nộp bài từ 3 ngày trở lên'],
    ['busyweek_20', 20, 4, 'Guồng quay đều', 'Có 20 tuần nộp bài từ 3 ngày trở lên'],
  ]),
  family('effort', 'weekend', 'Cuối tuần', 'bài nộp cuối tuần', 'House', [
    ['weekend_3', 3, 1, 'Cuối tuần chăm', 'Nộp 3 bài vào thứ Bảy, Chủ nhật'],
    ['weekend_10', 10, 2, 'Thứ Bảy học bài', 'Nộp 10 bài vào thứ Bảy, Chủ nhật'],
    ['weekend_25', 25, 3, 'Không bỏ cuối tuần', 'Nộp 25 bài vào thứ Bảy, Chủ nhật'],
    ['weekend_50', 50, 4, 'Cuối tuần vàng', 'Nộp 50 bài vào thứ Bảy, Chủ nhật'],
  ]),
  family('effort', 'morning', 'Buổi sáng', 'bài nộp từ 5 đến 9 giờ', 'Bird', [
    ['morning_3', 3, 1, 'Dậy sớm', 'Nộp 3 bài từ 5 đến 9 giờ sáng'],
    ['morning_10', 10, 2, 'Đón bình minh', 'Nộp 10 bài từ 5 đến 9 giờ sáng'],
    ['morning_25', 25, 3, 'Nắng sớm', 'Nộp 25 bài từ 5 đến 9 giờ sáng'],
    ['morning_50', 50, 4, 'Mặt trời nhỏ', 'Nộp 50 bài từ 5 đến 9 giờ sáng'],
  ]),
  family('effort', 'classwork', 'Trên lớp', 'bài làm trên lớp', 'Presentation', [
    ['classwork_3', 3, 1, 'Nhập cuộc', 'Nộp 3 bài làm trên lớp'],
    ['classwork_10', 10, 2, 'Tập trung', 'Nộp 10 bài làm trên lớp'],
    ['classwork_25', 25, 3, 'Hết mình', 'Nộp 25 bài làm trên lớp'],
    ['classwork_50', 50, 4, 'Trụ cột lớp học', 'Nộp 50 bài làm trên lớp'],
  ]),
  family('effort', 'level', 'Cấp độ', 'cấp', 'Lightning', [
    ['level_3', 3, 1, 'Cấp 3', 'Lên cấp 3'],
    ['level_5', 5, 2, 'Cấp 5', 'Lên cấp 5'],
    ['level_10', 10, 3, 'Cấp 10', 'Lên cấp 10'],
    ['level_15', 15, 3, 'Cấp 15', 'Lên cấp 15'],
    ['level_20', 20, 4, 'Cấp 20', 'Lên cấp 20'],
    ['level_30', 30, 5, 'Cấp 30', 'Lên cấp 30'],
    ['level_40', 40, 5, 'Cấp 40', 'Lên cấp 40'],
  ]),
  family('score', 'perfect', 'Điểm 10', 'bài điểm 10', 'Crown', [
    ['perfect_10', 1, 2, 'Điểm 10', 'Đạt 10 điểm một bài'],
    ['perfect_x3', 3, 3, 'Ba điểm 10', 'Có 3 bài đạt 10 điểm'],
    ['perfect_x10', 10, 4, 'Mười điểm 10', 'Có 10 bài đạt 10 điểm'],
    ['perfect_x25', 25, 5, 'Tuyệt đối', 'Có 25 bài đạt 10 điểm'],
    ['perfect_50', 50, 5, 'Năm mươi điểm 10', 'Có 50 bài đạt 10 điểm'],
  ]),
  family('score', 'perfectrun', 'Chuỗi điểm 10', 'bài điểm 10 liền nhau', 'Diamond', [
    ['perfectrun_2', 2, 3, 'Cú đúp', '2 bài liên tiếp đạt 10 điểm'],
    ['perfectrun_3', 3, 4, 'Cú ăn ba', '3 bài liên tiếp đạt 10 điểm'],
    ['perfectrun_5', 5, 5, 'Không tì vết', '5 bài liên tiếp đạt 10 điểm'],
  ]),
  family('score', 'nine', 'Từ 9 điểm', 'bài từ 9 điểm', 'Trophy', [
    ['nine_3', 3, 2, 'Ba bài giỏi', 'Có 3 bài từ 9 điểm'],
    ['nine_10', 10, 3, 'Mười bài giỏi', 'Có 10 bài từ 9 điểm'],
    ['nine_25', 25, 4, 'Xuất sắc đều', 'Có 25 bài từ 9 điểm'],
    ['nine_50', 50, 5, 'Hàng hiệu', 'Có 50 bài từ 9 điểm'],
  ]),
  family('score', 'good', 'Từ 8 điểm', 'bài từ 8 điểm', 'Medal', [
    ['good_5', 5, 1, 'Năm bài khá', 'Có 5 bài từ 8 điểm'],
    ['good_15', 15, 2, 'Mười lăm bài khá', 'Có 15 bài từ 8 điểm'],
    ['good_30', 30, 3, 'Chắc tay', 'Có 30 bài từ 8 điểm'],
    ['good_60', 60, 4, 'Chất lượng cao', 'Có 60 bài từ 8 điểm'],
    ['good_100', 100, 5, 'Trăm bài hay', 'Có 100 bài từ 8 điểm'],
  ]),
  family('score', 'form', 'Phong độ', 'bài từ 8 điểm liền nhau', 'Star', [
    ['form_3', 3, 2, 'Phong độ tốt', '3 bài liên tiếp từ 8 điểm'],
    ['form_5', 5, 3, 'Phong độ cao', '5 bài liên tiếp từ 8 điểm'],
    ['form_10', 10, 4, 'Phong độ đỉnh', '10 bài liên tiếp từ 8 điểm'],
    ['form_20', 20, 5, 'Bất bại', '20 bài liên tiếp từ 8 điểm'],
  ]),
  family('score', 'steady', 'Vững vàng', 'bài từ 5 điểm liền nhau', 'ShieldCheck', [
    ['steady_5', 5, 1, 'Đứng vững', '5 bài liên tiếp từ 5 điểm'],
    ['steady_10', 10, 2, 'Nền tảng chắc', '10 bài liên tiếp từ 5 điểm'],
    ['steady_25', 25, 3, 'Khó lung lay', '25 bài liên tiếp từ 5 điểm'],
    ['steady_50', 50, 4, 'Tường thành', '50 bài liên tiếp từ 5 điểm'],
  ]),
  family('score', 'average', 'Trung bình 5 bài', 'điểm trung bình 5 bài liền', 'Bars', [
    ['average_6', 6, 1, 'Trung bình 6', 'Trung bình 5 bài liền nhau từ 6 điểm'],
    ['average_7', 7, 2, 'Trung bình 7', 'Trung bình 5 bài liền nhau từ 7 điểm'],
    ['average_8', 8, 3, 'Trung bình 8', 'Trung bình 5 bài liền nhau từ 8 điểm'],
    ['average_9', 9, 4, 'Trung bình 9', 'Trung bình 5 bài liền nhau từ 9 điểm'],
    ['average_95', 9.5, 5, 'Trung bình 9,5', 'Trung bình 5 bài liền nhau từ 9,5 điểm'],
  ]),
  family('knowledge', 'correct', 'Câu đúng', 'câu đúng', 'CheckCircle', [
    ['correct_100', 100, 1, 'Trăm câu đúng', 'Đúng 100 câu các dạng'],
    ['correct_300', 300, 2, 'Ba trăm câu đúng', 'Đúng 300 câu các dạng'],
    ['correct_700', 700, 3, 'Kho kiến thức', 'Đúng 700 câu các dạng'],
    ['correct_1500', 1500, 4, 'Vựa kiến thức', 'Đúng 1500 câu các dạng'],
    ['correct_3000', 3000, 5, 'Từ điển sống', 'Đúng 3000 câu các dạng'],
  ]),
  family('knowledge', 'mcq', 'Trắc nghiệm', 'câu đúng', 'ListChecks', [
    ['mcq_50', 50, 1, 'Chọn chuẩn', 'Đúng 50 câu trắc nghiệm'],
    ['mcq_200', 200, 2, 'Mắt tinh', 'Đúng 200 câu trắc nghiệm'],
    ['mcq_500', 500, 3, 'Tay nhanh', 'Đúng 500 câu trắc nghiệm'],
    ['mcq_1000', 1000, 4, 'Nghìn câu đúng', 'Đúng 1000 câu trắc nghiệm'],
    ['mcq_2000', 2000, 5, 'Vua trắc nghiệm', 'Đúng 2000 câu trắc nghiệm'],
  ]),
  family('knowledge', 'tf', 'Đúng/Sai', 'câu trọn vẹn', 'CheckSquare', [
    ['tf_master', 5, 1, 'Đúng sai chuẩn', 'Đúng trọn vẹn 5 câu Đúng/Sai'],
    ['tf_25', 25, 2, 'Phân biệt giỏi', 'Đúng trọn vẹn 25 câu Đúng/Sai'],
    ['tf_100', 100, 3, 'Không thể đánh lừa', 'Đúng trọn vẹn 100 câu Đúng/Sai'],
    ['tf_250', 250, 4, 'Thẩm phán', 'Đúng trọn vẹn 250 câu Đúng/Sai'],
    ['tf_500', 500, 5, 'Cán cân công lý', 'Đúng trọn vẹn 500 câu Đúng/Sai'],
  ]),
  family('knowledge', 'short', 'Trả lời ngắn', 'câu đúng', 'Target', [
    ['short_sniper', 5, 1, 'Bắn tỉa', 'Đúng 5 câu trả lời ngắn'],
    ['short_25', 25, 2, 'Tính chắc', 'Đúng 25 câu trả lời ngắn'],
    ['short_100', 100, 3, 'Tính như máy', 'Đúng 100 câu trả lời ngắn'],
    ['short_250', 250, 4, 'Bậc thầy đáp số', 'Đúng 250 câu trả lời ngắn'],
    ['short_500', 500, 5, 'Siêu máy tính', 'Đúng 500 câu trả lời ngắn'],
  ]),
  family('knowledge', 'basic', 'Nền tảng', 'câu nhận biết, thông hiểu đúng', 'Books', [
    ['basic_50', 50, 1, 'Nắm cơ bản', 'Đúng 50 câu nhận biết, thông hiểu'],
    ['basic_200', 200, 2, 'Chắc cơ bản', 'Đúng 200 câu nhận biết, thông hiểu'],
    ['basic_600', 600, 3, 'Móng nhà vững', 'Đúng 600 câu nhận biết, thông hiểu'],
    ['basic_1500', 1500, 4, 'Không còn lỗ hổng', 'Đúng 1500 câu nhận biết, thông hiểu'],
  ]),
  family('knowledge', 'hard', 'Vận dụng', 'câu vận dụng đúng', 'Lightbulb', [
    ['hard_5', 5, 1, 'Biết vận dụng', 'Đúng 5 câu từ mức vận dụng'],
    ['hard_25', 25, 2, 'Vận dụng tốt', 'Đúng 25 câu từ mức vận dụng'],
    ['hard_75', 75, 3, 'Linh hoạt', 'Đúng 75 câu từ mức vận dụng'],
    ['hard_150', 150, 4, 'Sắc bén', 'Đúng 150 câu từ mức vận dụng'],
    ['hard_300', 300, 5, 'Bậc thầy vận dụng', 'Đúng 300 câu từ mức vận dụng'],
  ]),
  family('knowledge', 'expert', 'Vận dụng cao', 'câu vận dụng cao đúng', 'Mountain', [
    ['expert_2', 2, 2, 'Chạm đỉnh', 'Đúng 2 câu vận dụng cao'],
    ['expert_10', 10, 3, 'Leo núi', 'Đúng 10 câu vận dụng cao'],
    ['expert_30', 30, 4, 'Chinh phục', 'Đúng 30 câu vận dụng cao'],
    ['expert_75', 75, 5, 'Nóc nhà', 'Đúng 75 câu vận dụng cao'],
  ]),
  family('knowledge', 'topics', 'Chủ đề', 'chủ đề có câu đúng', 'Puzzle', [
    ['topics_3', 3, 1, 'Mở rộng', 'Có câu đúng ở 3 chủ đề'],
    ['topics_6', 6, 2, 'Đa năng', 'Có câu đúng ở 6 chủ đề'],
    ['topics_10', 10, 3, 'Toàn diện', 'Có câu đúng ở 10 chủ đề'],
    ['topics_15', 15, 4, 'Thông thạo', 'Có câu đúng ở 15 chủ đề'],
    ['topics_20', 20, 5, 'Bách khoa', 'Có câu đúng ở 20 chủ đề'],
  ]),
  family('knowledge', 'bigtest', 'Đề dài', 'câu đúng trong một bài', 'Notebook', [
    ['bigtest_10', 10, 1, 'Mười câu một bài', 'Đúng 10 câu trong cùng một bài'],
    ['bigtest_15', 15, 2, 'Mười lăm câu một bài', 'Đúng 15 câu trong cùng một bài'],
    ['bigtest_20', 20, 3, 'Hai mươi câu một bài', 'Đúng 20 câu trong cùng một bài'],
    ['bigtest_30', 30, 4, 'Sức bền', 'Đúng 30 câu trong cùng một bài'],
  ]),
  family('leap', 'comeback', 'Bứt phá', 'điểm tăng', 'TrendUp', [
    ['comeback', 2, 1, 'Bứt phá', 'Tăng từ 2 điểm trở lên so với bài trước'],
    ['comeback_3', 3, 2, 'Nhảy vọt', 'Tăng từ 3 điểm trở lên so với bài trước'],
    ['comeback_5', 5, 3, 'Lội ngược dòng', 'Tăng từ 5 điểm trở lên so với bài trước'],
  ]),
  family('leap', 'rise', 'Tăng liên tiếp', 'lần tăng điểm liền nhau', 'ChartLine', [
    ['rise_2', 2, 1, 'Đà tăng', 'Điểm tăng 2 bài liên tiếp'],
    ['rise_3', 3, 2, 'Tăng tốc', 'Điểm tăng 3 bài liên tiếp'],
    ['rise_4', 4, 3, 'Thẳng tiến', 'Điểm tăng 4 bài liên tiếp'],
    ['rise_5', 5, 4, 'Không thể cản', 'Điểm tăng 5 bài liên tiếp'],
  ]),
  family('leap', 'rebound', 'Đứng dậy', 'lần vươn lên', 'ArrowUp', [
    ['rebound_1', 1, 1, 'Đứng dậy', 'Đạt từ 7 điểm ngay sau một bài dưới 5'],
    ['rebound_3', 3, 2, 'Không bỏ cuộc', '3 lần đạt từ 7 điểm ngay sau một bài dưới 5'],
    ['rebound_6', 6, 3, 'Lửa thử vàng', '6 lần đạt từ 7 điểm ngay sau một bài dưới 5'],
  ]),
  family('leap', 'record', 'Kỷ lục', 'lần vượt điểm cao nhất', 'RocketLaunch', [
    ['record_1', 1, 1, 'Kỷ lục mới', 'Vượt điểm cao nhất của chính mình'],
    ['record_3', 3, 2, 'Vượt chính mình', '3 lần vượt điểm cao nhất của chính mình'],
    ['record_5', 5, 3, 'Phá giới hạn', '5 lần vượt điểm cao nhất của chính mình'],
    ['record_8', 8, 4, 'Không trần', '8 lần vượt điểm cao nhất của chính mình'],
  ]),
  family('leap', 'collect', 'Bộ sưu tập', 'thành tựu đã đạt', 'Sparkle', [
    ['collect_10', 10, 1, 'Mười thành tựu', 'Đạt 10 thành tựu'],
    ['collect_25', 25, 2, 'Tủ huy chương', 'Đạt 25 thành tựu'],
    ['collect_50', 50, 3, 'Phòng truyền thống', 'Đạt 50 thành tựu'],
    ['collect_80', 80, 4, 'Bảo tàng', 'Đạt 80 thành tựu'],
    ['collect_110', 110, 5, 'Huyền thoại Toán 12', 'Đạt 110 thành tựu'],
  ]),
];
export const BADGES = Object.fromEntries(BADGE_FAMILIES.flatMap((f) => f.badges.map((b) => [b.id, b]))) as Record<BadgeId, BadgeDef>;
export const badgeOf = (id: BadgeId): BadgeDef => BADGES[id]!;

/** Dữ liệu tối thiểu của một lần nộp để tính phần thưởng. Sắp xếp theo submittedAt tăng dần. */
export interface SubmissionFact {
  attemptId: string;
  kind: AssignmentKind;
  submittedAt: string; // ISO
  dueAt: string | null;
  score10: number;
  /** số câu đúng hoàn toàn theo dạng */
  correctByType: Partial<Record<QuestionType, number>>;
  /** số câu đúng hoàn toàn theo mức độ; bài rất cũ có thể không ghi mức độ */
  correctByLevel?: Partial<Record<Level, number>>;
  /** các chủ đề có ít nhất một câu đúng */
  topics?: string[];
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

const DAY_MS = 86_400_000;
const add = (m: Map<number, Set<string>>, k: number, v: string) => m.set(k, (m.get(k) ?? new Set<string>()).add(v)).get(k)!;

/** Duyệt lịch sử theo thứ tự thời gian, trả về trạng thái + huy hiệu kèm thời điểm đạt. */
export function computeRewards(facts: SubmissionFact[]): RewardState {
  const sorted = [...facts].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
  const best = Object.fromEntries(BADGE_FAMILIES.map((f) => [f.id, 0])) as Record<BadgeFamilyId, number>;
  const badges: RewardState['badges'] = [];
  const got = new Set<BadgeId>();
  const days = new Set<string>();
  const months = new Set<string>();
  const topics = new Set<string>();
  /** tuần (bắt đầu thứ Hai) → các ngày có nộp bài */
  const weeks = new Map<number, Set<string>>();
  const scores: number[] = [];
  let [xp, streak, form, steady, perfectRun, rise, weekRun] = [0, 0, 0, 0, 0, 0, 0];
  let lastWeek = -1;
  let top: number | null = null;
  const max = (id: BadgeFamilyId, v: number) => (best[id] = Math.max(best[id], v));

  for (const f of sorted) {
    xp += xpFor(f);
    best.submit++;

    // Hạn nộp
    if (f.kind === 'homework') {
      streak = isOnTime(f) ? streak + 1 : 0;
      max('streak', streak);
      if (f.dueAt && isOnTime(f)) best.ontime++;
      if (f.dueAt && Date.parse(f.dueAt) - Date.parse(f.submittedAt) >= DAY_MS) best.early++;
    } else best.classwork++;

    // Ngày giờ học, theo giờ Việt Nam
    const local = Date.parse(f.submittedAt) + 7 * 3_600_000;
    const day = vnDate(new Date(f.submittedAt));
    const dayNo = Math.floor(local / DAY_MS); // 01/01/1970 là thứ Năm
    const week = Math.floor((dayNo + 3) / 7);
    const weekday = (dayNo + 3) % 7; // 0 là thứ Hai
    const hour = Math.floor((local % DAY_MS) / 3_600_000);
    best.days = days.add(day).size;
    best.months = months.add(day.slice(0, 7)).size;
    if (week !== lastWeek) weekRun = week === lastWeek + 1 ? weekRun + 1 : 1;
    lastWeek = week;
    max('weeks', weekRun);
    add(weeks, week, day);
    best.busyweek = [...weeks.values()].filter((d) => d.size >= 3).length;
    if (weekday >= 5) best.weekend++;
    if (hour >= 5 && hour < 9) best.morning++;

    // Điểm số
    const s = f.score10;
    const prev = scores.at(-1);
    scores.push(s);
    if (s >= 10) best.perfect++;
    if (s >= 9) best.nine++;
    if (s >= 8) best.good++;
    perfectRun = s >= 10 ? perfectRun + 1 : 0;
    form = s >= 8 ? form + 1 : 0;
    steady = s >= 5 ? steady + 1 : 0;
    max('perfectrun', perfectRun);
    max('form', form);
    max('steady', steady);
    // Làm tròn để sai số số thực không làm hụt mốc (vd 7,2 - 5,2)
    if (scores.length >= 5) max('average', Math.round(scores.slice(-5).reduce((a, b) => a + b, 0) * 20) / 100);
    if (prev !== undefined) {
      max('comeback', Math.round((s - prev) * 100) / 100);
      rise = s > prev ? rise + 1 : 0;
      max('rise', rise);
      if (prev < 5 && s >= 7) best.rebound++;
    }
    if (top !== null && s > top) best.record++;
    top = Math.max(top ?? 0, s);

    // Kiến thức
    const { mcq = 0, tf = 0, short = 0 } = f.correctByType;
    best.mcq += mcq;
    best.tf += tf;
    best.short += short;
    best.correct += mcq + tf + short;
    max('bigtest', mcq + tf + short);
    const lv = f.correctByLevel ?? {};
    best.basic += (lv[1] ?? 0) + (lv[2] ?? 0);
    best.hard += (lv[3] ?? 0) + (lv[4] ?? 0);
    best.expert += lv[4] ?? 0;
    for (const t of f.topics ?? []) topics.add(t);
    best.topics = topics.size;
    best.level = levelFromXp(xp).level;

    for (const fam of BADGE_FAMILIES) {
      if (fam.id === 'collect') best.collect = got.size;
      for (const b of fam.badges)
        if (!got.has(b.id) && best[fam.id] >= b.goal) {
          got.add(b.id);
          badges.push({ id: b.id, earnedAt: f.submittedAt, attemptId: f.attemptId });
        }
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
