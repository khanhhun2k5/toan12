// Cơ chế khích lệ: điểm kinh nghiệm (XP), cấp độ, chuỗi nộp đúng hạn, huy hiệu.
// Tính hoàn toàn từ lịch sử bài làm nên không cần bảng riêng, không lệch dữ liệu.
import { t } from './i18n';
import { vnDate } from './money';
import type { AssignmentKind, BadgeFamilyId, BadgeId, Level, QuestionType } from './types';

/** Bậc của thành tựu: bậc càng cao thì huy chương và màn chúc mừng càng lớn */
export type BadgeTier = 1 | 2 | 3 | 4 | 5;
export const TIER_LABELS: Record<BadgeTier, string> = { 1: t('Đồng'), 2: t('Bạc'), 3: t('Vàng'), 4: t('Bạch kim'), 5: t('Huyền thoại') };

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
export const GROUP_LABELS: Record<BadgeGroup, string> = { effort: t('Chăm chỉ'), score: t('Điểm số'), knowledge: t('Kiến thức'), leap: t('Bứt phá') };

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
  family('effort', 'submit', t('Nộp bài'), t('bài đã nộp'), 'Flag', [
    ['first_submit', 1, 1, t('Khởi động'), t('Nộp bài đầu tiên')],
    ['ten_homeworks', 10, 2, t('Mười bài'), t('Nộp 10 bài')],
    ['submit_25', 25, 3, t('Đều tay'), t('Nộp 25 bài')],
    ['submit_50', 50, 4, t('Dày công'), t('Nộp 50 bài')],
    ['submit_100', 100, 5, t('Trăm bài'), t('Nộp 100 bài')],
    ['submit_200', 200, 5, t('Hai trăm bài'), t('Nộp 200 bài')],
  ]),
  family('effort', 'streak', t('Đúng hạn'), t('bài đúng hạn liền nhau'), 'Fire', [
    ['streak_3', 3, 1, t('Chăm chỉ'), t('3 bài về nhà liên tiếp nộp đúng hạn')],
    ['streak_7', 7, 2, t('Bền bỉ'), t('7 bài về nhà liên tiếp nộp đúng hạn')],
    ['streak_15', 15, 3, t('Kỷ luật'), t('15 bài về nhà liên tiếp nộp đúng hạn')],
    ['streak_30', 30, 4, t('Vững như núi'), t('30 bài về nhà liên tiếp nộp đúng hạn')],
    ['streak_50', 50, 5, t('Không lỡ hẹn'), t('50 bài về nhà liên tiếp nộp đúng hạn')],
  ]),
  family('effort', 'ontime', t('Giữ lời'), t('bài đúng hạn'), 'Clock', [
    ['ontime_10', 10, 1, t('Giữ lời'), t('Có 10 bài về nhà nộp đúng hạn')],
    ['ontime_30', 30, 2, t('Đáng tin'), t('Có 30 bài về nhà nộp đúng hạn')],
    ['ontime_60', 60, 3, t('Chuẩn giờ'), t('Có 60 bài về nhà nộp đúng hạn')],
    ['ontime_120', 120, 4, t('Đồng hồ sống'), t('Có 120 bài về nhà nộp đúng hạn')],
  ]),
  family('effort', 'early', t('Nộp sớm'), t('bài nộp sớm'), 'Hourglass', [
    ['early_bird', 1, 1, t('Nộp sớm'), t('Nộp trước hạn ít nhất 24 giờ')],
    ['early_5', 5, 2, t('Chủ động'), t('5 bài nộp trước hạn ít nhất 24 giờ')],
    ['early_20', 20, 3, t('Đi trước'), t('20 bài nộp trước hạn ít nhất 24 giờ')],
    ['early_50', 50, 4, t('Luôn sẵn sàng'), t('50 bài nộp trước hạn ít nhất 24 giờ')],
    ['early_100', 100, 5, t('Vượt thời gian'), t('100 bài nộp trước hạn ít nhất 24 giờ')],
  ]),
  family('effort', 'days', t('Số ngày học'), t('ngày có nộp bài'), 'CalendarCheck', [
    ['days_5', 5, 1, t('Năm ngày'), t('Nộp bài vào 5 ngày khác nhau')],
    ['days_15', 15, 2, t('Thành nếp'), t('Nộp bài vào 15 ngày khác nhau')],
    ['days_40', 40, 3, t('Quen tay'), t('Nộp bài vào 40 ngày khác nhau')],
    ['days_80', 80, 4, t('Tích tiểu thành đại'), t('Nộp bài vào 80 ngày khác nhau')],
    ['days_150', 150, 5, t('Trường kỳ'), t('Nộp bài vào 150 ngày khác nhau')],
  ]),
  family('effort', 'weeks', t('Tuần liền'), t('tuần liền có nộp bài'), 'Stairs', [
    ['weeks_2', 2, 1, t('Hai tuần liền'), t('2 tuần liên tiếp có nộp bài')],
    ['weeks_4', 4, 2, t('Trọn bốn tuần'), t('4 tuần liên tiếp có nộp bài')],
    ['weeks_8', 8, 3, t('Không nghỉ tuần nào'), t('8 tuần liên tiếp có nộp bài')],
    ['weeks_16', 16, 4, t('Trọn học kỳ'), t('16 tuần liên tiếp có nộp bài')],
    ['weeks_30', 30, 5, t('Đường dài'), t('30 tuần liên tiếp có nộp bài')],
  ]),
  family('effort', 'months', t('Tháng học'), t('tháng có nộp bài'), 'CalendarBlank', [
    ['months_2', 2, 1, t('Hai tháng'), t('Có 2 tháng nộp bài')],
    ['months_4', 4, 2, t('Bốn tháng'), t('Có 4 tháng nộp bài')],
    ['months_6', 6, 3, t('Nửa năm'), t('Có 6 tháng nộp bài')],
    ['months_9', 9, 4, t('Trọn năm học'), t('Có 9 tháng nộp bài')],
    ['months_12', 12, 5, t('Đủ mười hai tháng'), t('Có 12 tháng nộp bài')],
  ]),
  family('effort', 'busyweek', t('Tuần chăm'), t('tuần học từ 3 ngày'), 'CalendarStats', [
    ['busyweek_1', 1, 1, t('Tuần chăm'), t('Có 1 tuần nộp bài từ 3 ngày trở lên')],
    ['busyweek_4', 4, 2, t('Bốn tuần chăm'), t('Có 4 tuần nộp bài từ 3 ngày trở lên')],
    ['busyweek_10', 10, 3, t('Mười tuần chăm'), t('Có 10 tuần nộp bài từ 3 ngày trở lên')],
    ['busyweek_20', 20, 4, t('Guồng quay đều'), t('Có 20 tuần nộp bài từ 3 ngày trở lên')],
  ]),
  family('effort', 'weekend', t('Cuối tuần'), t('bài nộp cuối tuần'), 'House', [
    ['weekend_3', 3, 1, t('Cuối tuần chăm'), t('Nộp 3 bài vào thứ Bảy, Chủ nhật')],
    ['weekend_10', 10, 2, t('Thứ Bảy học bài'), t('Nộp 10 bài vào thứ Bảy, Chủ nhật')],
    ['weekend_25', 25, 3, t('Không bỏ cuối tuần'), t('Nộp 25 bài vào thứ Bảy, Chủ nhật')],
    ['weekend_50', 50, 4, t('Cuối tuần vàng'), t('Nộp 50 bài vào thứ Bảy, Chủ nhật')],
  ]),
  family('effort', 'morning', t('Buổi sáng'), t('bài nộp từ 5 đến 9 giờ'), 'Bird', [
    ['morning_3', 3, 1, t('Dậy sớm'), t('Nộp 3 bài từ 5 đến 9 giờ sáng')],
    ['morning_10', 10, 2, t('Đón bình minh'), t('Nộp 10 bài từ 5 đến 9 giờ sáng')],
    ['morning_25', 25, 3, t('Nắng sớm'), t('Nộp 25 bài từ 5 đến 9 giờ sáng')],
    ['morning_50', 50, 4, t('Mặt trời nhỏ'), t('Nộp 50 bài từ 5 đến 9 giờ sáng')],
  ]),
  family('effort', 'classwork', t('Trên lớp'), t('bài làm trên lớp'), 'Presentation', [
    ['classwork_3', 3, 1, t('Nhập cuộc'), t('Nộp 3 bài làm trên lớp')],
    ['classwork_10', 10, 2, t('Tập trung'), t('Nộp 10 bài làm trên lớp')],
    ['classwork_25', 25, 3, t('Hết mình'), t('Nộp 25 bài làm trên lớp')],
    ['classwork_50', 50, 4, t('Trụ cột lớp học'), t('Nộp 50 bài làm trên lớp')],
  ]),
  family('effort', 'level', t('Cấp độ'), t('cấp'), 'Lightning', [
    ['level_3', 3, 1, t('Cấp 3'), t('Lên cấp 3')],
    ['level_5', 5, 2, t('Cấp 5'), t('Lên cấp 5')],
    ['level_10', 10, 3, t('Cấp 10'), t('Lên cấp 10')],
    ['level_15', 15, 3, t('Cấp 15'), t('Lên cấp 15')],
    ['level_20', 20, 4, t('Cấp 20'), t('Lên cấp 20')],
    ['level_30', 30, 5, t('Cấp 30'), t('Lên cấp 30')],
    ['level_40', 40, 5, t('Cấp 40'), t('Lên cấp 40')],
  ]),
  family('score', 'perfect', t('Điểm 10'), t('bài điểm 10'), 'Crown', [
    ['perfect_10', 1, 2, t('Điểm 10'), t('Đạt 10 điểm một bài')],
    ['perfect_x3', 3, 3, t('Ba điểm 10'), t('Có 3 bài đạt 10 điểm')],
    ['perfect_x10', 10, 4, t('Mười điểm 10'), t('Có 10 bài đạt 10 điểm')],
    ['perfect_x25', 25, 5, t('Tuyệt đối'), t('Có 25 bài đạt 10 điểm')],
    ['perfect_50', 50, 5, t('Năm mươi điểm 10'), t('Có 50 bài đạt 10 điểm')],
  ]),
  family('score', 'perfectrun', t('Chuỗi điểm 10'), t('bài điểm 10 liền nhau'), 'Diamond', [
    ['perfectrun_2', 2, 3, t('Cú đúp'), t('2 bài liên tiếp đạt 10 điểm')],
    ['perfectrun_3', 3, 4, t('Cú ăn ba'), t('3 bài liên tiếp đạt 10 điểm')],
    ['perfectrun_5', 5, 5, t('Không tì vết'), t('5 bài liên tiếp đạt 10 điểm')],
  ]),
  family('score', 'nine', t('Từ 9 điểm'), t('bài từ 9 điểm'), 'Trophy', [
    ['nine_3', 3, 2, t('Ba bài giỏi'), t('Có 3 bài từ 9 điểm')],
    ['nine_10', 10, 3, t('Mười bài giỏi'), t('Có 10 bài từ 9 điểm')],
    ['nine_25', 25, 4, t('Xuất sắc đều'), t('Có 25 bài từ 9 điểm')],
    ['nine_50', 50, 5, t('Hàng hiệu'), t('Có 50 bài từ 9 điểm')],
  ]),
  family('score', 'good', t('Từ 8 điểm'), t('bài từ 8 điểm'), 'Medal', [
    ['good_5', 5, 1, t('Năm bài khá'), t('Có 5 bài từ 8 điểm')],
    ['good_15', 15, 2, t('Mười lăm bài khá'), t('Có 15 bài từ 8 điểm')],
    ['good_30', 30, 3, t('Chắc tay'), t('Có 30 bài từ 8 điểm')],
    ['good_60', 60, 4, t('Chất lượng cao'), t('Có 60 bài từ 8 điểm')],
    ['good_100', 100, 5, t('Trăm bài hay'), t('Có 100 bài từ 8 điểm')],
  ]),
  family('score', 'form', t('Phong độ'), t('bài từ 8 điểm liền nhau'), 'Star', [
    ['form_3', 3, 2, t('Phong độ tốt'), t('3 bài liên tiếp từ 8 điểm')],
    ['form_5', 5, 3, t('Phong độ cao'), t('5 bài liên tiếp từ 8 điểm')],
    ['form_10', 10, 4, t('Phong độ đỉnh'), t('10 bài liên tiếp từ 8 điểm')],
    ['form_20', 20, 5, t('Bất bại'), t('20 bài liên tiếp từ 8 điểm')],
  ]),
  family('score', 'steady', t('Vững vàng'), t('bài từ 5 điểm liền nhau'), 'ShieldCheck', [
    ['steady_5', 5, 1, t('Đứng vững'), t('5 bài liên tiếp từ 5 điểm')],
    ['steady_10', 10, 2, t('Nền tảng chắc'), t('10 bài liên tiếp từ 5 điểm')],
    ['steady_25', 25, 3, t('Khó lung lay'), t('25 bài liên tiếp từ 5 điểm')],
    ['steady_50', 50, 4, t('Tường thành'), t('50 bài liên tiếp từ 5 điểm')],
  ]),
  family('score', 'average', t('Trung bình 5 bài'), t('điểm trung bình 5 bài liền'), 'Bars', [
    ['average_6', 6, 1, t('Trung bình 6'), t('Trung bình 5 bài liền nhau từ 6 điểm')],
    ['average_7', 7, 2, t('Trung bình 7'), t('Trung bình 5 bài liền nhau từ 7 điểm')],
    ['average_8', 8, 3, t('Trung bình 8'), t('Trung bình 5 bài liền nhau từ 8 điểm')],
    ['average_9', 9, 4, t('Trung bình 9'), t('Trung bình 5 bài liền nhau từ 9 điểm')],
    ['average_95', 9.5, 5, t('Trung bình 9,5'), t('Trung bình 5 bài liền nhau từ 9,5 điểm')],
  ]),
  family('knowledge', 'correct', t('Câu đúng'), t('câu đúng'), 'CheckCircle', [
    ['correct_100', 100, 1, t('Trăm câu đúng'), t('Đúng 100 câu các dạng')],
    ['correct_300', 300, 2, t('Ba trăm câu đúng'), t('Đúng 300 câu các dạng')],
    ['correct_700', 700, 3, t('Kho kiến thức'), t('Đúng 700 câu các dạng')],
    ['correct_1500', 1500, 4, t('Vựa kiến thức'), t('Đúng 1500 câu các dạng')],
    ['correct_3000', 3000, 5, t('Từ điển sống'), t('Đúng 3000 câu các dạng')],
  ]),
  family('knowledge', 'mcq', t('Trắc nghiệm'), t('câu đúng'), 'ListChecks', [
    ['mcq_50', 50, 1, t('Chọn chuẩn'), t('Đúng 50 câu trắc nghiệm')],
    ['mcq_200', 200, 2, t('Mắt tinh'), t('Đúng 200 câu trắc nghiệm')],
    ['mcq_500', 500, 3, t('Tay nhanh'), t('Đúng 500 câu trắc nghiệm')],
    ['mcq_1000', 1000, 4, t('Nghìn câu đúng'), t('Đúng 1000 câu trắc nghiệm')],
    ['mcq_2000', 2000, 5, t('Vua trắc nghiệm'), t('Đúng 2000 câu trắc nghiệm')],
  ]),
  family('knowledge', 'tf', t('Đúng/Sai'), t('câu trọn vẹn'), 'CheckSquare', [
    ['tf_master', 5, 1, t('Đúng sai chuẩn'), t('Đúng trọn vẹn 5 câu Đúng/Sai')],
    ['tf_25', 25, 2, t('Phân biệt giỏi'), t('Đúng trọn vẹn 25 câu Đúng/Sai')],
    ['tf_100', 100, 3, t('Không thể đánh lừa'), t('Đúng trọn vẹn 100 câu Đúng/Sai')],
    ['tf_250', 250, 4, t('Thẩm phán'), t('Đúng trọn vẹn 250 câu Đúng/Sai')],
    ['tf_500', 500, 5, t('Cán cân công lý'), t('Đúng trọn vẹn 500 câu Đúng/Sai')],
  ]),
  family('knowledge', 'short', t('Trả lời ngắn'), t('câu đúng'), 'Target', [
    ['short_sniper', 5, 1, t('Bắn tỉa'), t('Đúng 5 câu trả lời ngắn')],
    ['short_25', 25, 2, t('Tính chắc'), t('Đúng 25 câu trả lời ngắn')],
    ['short_100', 100, 3, t('Tính như máy'), t('Đúng 100 câu trả lời ngắn')],
    ['short_250', 250, 4, t('Bậc thầy đáp số'), t('Đúng 250 câu trả lời ngắn')],
    ['short_500', 500, 5, t('Siêu máy tính'), t('Đúng 500 câu trả lời ngắn')],
  ]),
  family('knowledge', 'basic', t('Nền tảng'), t('câu nhận biết, thông hiểu đúng'), 'Books', [
    ['basic_50', 50, 1, t('Nắm cơ bản'), t('Đúng 50 câu nhận biết, thông hiểu')],
    ['basic_200', 200, 2, t('Chắc cơ bản'), t('Đúng 200 câu nhận biết, thông hiểu')],
    ['basic_600', 600, 3, t('Móng nhà vững'), t('Đúng 600 câu nhận biết, thông hiểu')],
    ['basic_1500', 1500, 4, t('Không còn lỗ hổng'), t('Đúng 1500 câu nhận biết, thông hiểu')],
  ]),
  family('knowledge', 'hard', t('Vận dụng'), t('câu vận dụng đúng'), 'Lightbulb', [
    ['hard_5', 5, 1, t('Biết vận dụng'), t('Đúng 5 câu từ mức vận dụng')],
    ['hard_25', 25, 2, t('Vận dụng tốt'), t('Đúng 25 câu từ mức vận dụng')],
    ['hard_75', 75, 3, t('Linh hoạt'), t('Đúng 75 câu từ mức vận dụng')],
    ['hard_150', 150, 4, t('Sắc bén'), t('Đúng 150 câu từ mức vận dụng')],
    ['hard_300', 300, 5, t('Bậc thầy vận dụng'), t('Đúng 300 câu từ mức vận dụng')],
  ]),
  family('knowledge', 'expert', t('Vận dụng cao'), t('câu vận dụng cao đúng'), 'Mountain', [
    ['expert_2', 2, 2, t('Chạm đỉnh'), t('Đúng 2 câu vận dụng cao')],
    ['expert_10', 10, 3, t('Leo núi'), t('Đúng 10 câu vận dụng cao')],
    ['expert_30', 30, 4, t('Chinh phục'), t('Đúng 30 câu vận dụng cao')],
    ['expert_75', 75, 5, t('Nóc nhà'), t('Đúng 75 câu vận dụng cao')],
  ]),
  family('knowledge', 'topics', t('Chủ đề'), t('chủ đề có câu đúng'), 'Puzzle', [
    ['topics_3', 3, 1, t('Mở rộng'), t('Có câu đúng ở 3 chủ đề')],
    ['topics_6', 6, 2, t('Đa năng'), t('Có câu đúng ở 6 chủ đề')],
    ['topics_10', 10, 3, t('Toàn diện'), t('Có câu đúng ở 10 chủ đề')],
    ['topics_15', 15, 4, t('Thông thạo'), t('Có câu đúng ở 15 chủ đề')],
    ['topics_20', 20, 5, t('Bách khoa'), t('Có câu đúng ở 20 chủ đề')],
  ]),
  family('knowledge', 'bigtest', t('Đề dài'), t('câu đúng trong một bài'), 'Notebook', [
    ['bigtest_10', 10, 1, t('Mười câu một bài'), t('Đúng 10 câu trong cùng một bài')],
    ['bigtest_15', 15, 2, t('Mười lăm câu một bài'), t('Đúng 15 câu trong cùng một bài')],
    ['bigtest_20', 20, 3, t('Hai mươi câu một bài'), t('Đúng 20 câu trong cùng một bài')],
    ['bigtest_30', 30, 4, t('Sức bền'), t('Đúng 30 câu trong cùng một bài')],
  ]),
  family('leap', 'comeback', t('Bứt phá'), t('điểm tăng'), 'TrendUp', [
    ['comeback', 2, 1, t('Bứt phá'), t('Tăng từ 2 điểm trở lên so với bài trước')],
    ['comeback_3', 3, 2, t('Nhảy vọt'), t('Tăng từ 3 điểm trở lên so với bài trước')],
    ['comeback_5', 5, 3, t('Lội ngược dòng'), t('Tăng từ 5 điểm trở lên so với bài trước')],
  ]),
  family('leap', 'rise', t('Tăng liên tiếp'), t('lần tăng điểm liền nhau'), 'ChartLine', [
    ['rise_2', 2, 1, t('Đà tăng'), t('Điểm tăng 2 bài liên tiếp')],
    ['rise_3', 3, 2, t('Tăng tốc'), t('Điểm tăng 3 bài liên tiếp')],
    ['rise_4', 4, 3, t('Thẳng tiến'), t('Điểm tăng 4 bài liên tiếp')],
    ['rise_5', 5, 4, t('Không thể cản'), t('Điểm tăng 5 bài liên tiếp')],
  ]),
  family('leap', 'rebound', t('Đứng dậy'), t('lần vươn lên'), 'ArrowUp', [
    ['rebound_1', 1, 1, t('Đứng dậy'), t('Đạt từ 7 điểm ngay sau một bài dưới 5')],
    ['rebound_3', 3, 2, t('Không bỏ cuộc'), t('3 lần đạt từ 7 điểm ngay sau một bài dưới 5')],
    ['rebound_6', 6, 3, t('Lửa thử vàng'), t('6 lần đạt từ 7 điểm ngay sau một bài dưới 5')],
  ]),
  family('leap', 'record', t('Kỷ lục'), t('lần vượt điểm cao nhất'), 'RocketLaunch', [
    ['record_1', 1, 1, t('Kỷ lục mới'), t('Vượt điểm cao nhất của chính mình')],
    ['record_3', 3, 2, t('Vượt chính mình'), t('3 lần vượt điểm cao nhất của chính mình')],
    ['record_5', 5, 3, t('Phá giới hạn'), t('5 lần vượt điểm cao nhất của chính mình')],
    ['record_8', 8, 4, t('Không trần'), t('8 lần vượt điểm cao nhất của chính mình')],
  ]),
  family('leap', 'collect', t('Bộ sưu tập'), t('thành tựu đã đạt'), 'Sparkle', [
    ['collect_10', 10, 1, t('Mười thành tựu'), t('Đạt 10 thành tựu')],
    ['collect_25', 25, 2, t('Tủ huy chương'), t('Đạt 25 thành tựu')],
    ['collect_50', 50, 3, t('Phòng truyền thống'), t('Đạt 50 thành tựu')],
    ['collect_80', 80, 4, t('Bảo tàng'), t('Đạt 80 thành tựu')],
    ['collect_110', 110, 5, t('Huyền thoại Toán 12'), t('Đạt 110 thành tựu')],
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
  if (score10 >= 10) return t('Tuyệt đối! Em làm đúng tất cả.');
  if (score10 >= 8.5) return t('Xuất sắc! Chỉ còn một chút nữa là trọn điểm.');
  if (score10 >= 7) return t('Làm tốt lắm! Xem lại vài câu sai là em sẽ tiến bộ nhanh.');
  if (score10 >= 5) return t('Em đã nắm được phần cơ bản. Cùng xem lời giải để vững hơn nhé.');
  return t('Không sao cả, mỗi lần sai là một lần học. Đọc lời giải rồi thử lại nhé!');
}
