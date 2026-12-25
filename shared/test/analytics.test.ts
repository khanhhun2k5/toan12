import { describe, expect, it } from 'vitest';
import { averageScore, focusTopic, learningGaps, monthLearning, onTimeRate, scoreTrend, skillGrid, sliceLearning, studentAlerts, studyCalendar, type ClassRow, type LearningData, type LearningFact } from '../src';

const asOf = '2026-12-25T05:00:00.000Z';
const ago = (d: number) => new Date(Date.parse(asOf) - d * 86_400_000).toISOString();
const fact = (attemptId: string, topic: string, earned: number, max: number, x: Partial<LearningFact> = {}): LearningFact => ({ attemptId, topic, subtopic: 'Dạng 1', type: 'mcq', level: 2, earned, max, count: 4, lost: earned < max ? 1 : 0, ...x });
const data: LearningData = {
  studentId: 's',
  studentName: 'A',
  asOf,
  attempts: [
    { id: 'old', date: ago(40), title: 'Cũ', kind: 'homework', score10: 5, durationSec: 60 },
    { id: 'a', date: ago(10), title: 'A', kind: 'homework', score10: 6, durationSec: 60 },
    { id: 'b', date: ago(1), title: 'B', kind: 'classwork', score10: 9, durationSec: null },
  ],
  facts: [fact('old', 'Tích phân', 0, 1), fact('a', 'Tích phân', 0.25, 1), fact('a', 'Mặt cầu', 1, 2, { subtopic: 'Tâm', count: 2 }), fact('b', 'Đạo hàm', 1, 1, { type: 'tf', level: 4 })],
  homework: [
    { assignedAt: ago(12), dueAt: ago(9), status: 'submitted' },
    { assignedAt: ago(5), dueAt: ago(2), status: 'overdue' },
    { assignedAt: ago(1), dueAt: ago(-3), status: 'pending' },
    { assignedAt: ago(45), dueAt: ago(39), status: 'late' },
  ],
  sessions: [{ date: '2026-12-25', rating: 5 }],
};

describe('cắt kỳ và so với kỳ trước', () => {
  it('kỳ 30 ngày không lẫn dữ liệu kỳ trước', () => {
    const { cur, prev } = sliceLearning(data, 30, 'all');
    expect(averageScore(cur)).toBe(7.5);
    expect(averageScore(prev)).toBe(5);
    expect(cur.facts).toHaveLength(3);
    expect(prev.facts).toHaveLength(1);
  });
  it('lọc theo loại bài kéo theo cả câu hỏi của bài đó', () => {
    const { cur } = sliceLearning(data, 30, 'classwork');
    expect(cur.attempts.map((a) => a.id)).toEqual(['b']);
    expect(cur.facts.map((f) => f.topic)).toEqual(['Đạo hàm']);
  });
  it('tỉ lệ đúng hạn bỏ qua bài còn hạn', () => {
    expect(onTimeRate(sliceLearning(data, 30, 'all').cur)).toEqual({ rate: 0.5, onTime: 1, late: 0, missed: 1, total: 2 });
    expect(onTimeRate({ attempts: [], facts: [], homework: [] })).toBeNull();
  });
});

describe('cắt theo tháng cho báo cáo phụ huynh', () => {
  it('lấy đúng tháng và tháng liền trước', () => {
    const { cur, prev, recent } = monthLearning(data, '2026-12');
    expect(cur.attempts.map((a) => a.id)).toEqual(['a', 'b']);
    expect(cur.facts).toHaveLength(3);
    expect(cur.sessions).toHaveLength(1);
    expect(prev.attempts.map((a) => a.id)).toEqual(['old']);
    expect(recent).toHaveLength(3);
    expect(monthLearning(data, '2026-11').recent.map((a) => a.id)).toEqual(['old']);
  });
  it('ranh giới tháng tính theo giờ Việt Nam', () => {
    const d = { ...data, attempts: [{ ...data.attempts[0]!, id: 'x', date: '2026-11-30T18:00:00.000Z' }] }; // 01:00 ngày 1/12
    expect(monthLearning(d, '2026-12').cur.attempts.map((a) => a.id)).toEqual(['x']);
    expect(monthLearning(d, '2027-01').prev.attempts.map((a) => a.id)).toEqual(['x']);
  });
});

describe('điểm mất', () => {
  const gaps = learningGaps(sliceLearning(data, 30, 'all').cur.facts);
  it('xếp theo điểm mất, tỉ trọng cộng lại bằng 1', () => {
    expect(gaps.map((g) => g.label)).toEqual(['Mặt cầu', 'Tích phân', 'Đạo hàm']);
    expect(gaps.reduce((s, g) => s + g.share, 0)).toBeCloseTo(1);
  });
  it('trọng tâm bỏ qua chủ đề quá ít câu', () => {
    expect(gaps[0]!.enough).toBe(false);
    expect(focusTopic(gaps)!.label).toBe('Tích phân');
    expect(focusTopic(gaps.filter((g) => g.label === 'Đạo hàm'))).toBeNull();
  });
  it('khoan xuống dạng bài của một chủ đề', () => {
    expect(learningGaps(data.facts, 'Mặt cầu').map((g) => g.label)).toEqual(['Tâm']);
  });
  it('lưới 3 dạng câu x 4 mức độ, ô trống là null', () => {
    const g = skillGrid(data.facts);
    expect(g).toHaveLength(12);
    expect(g.find((c) => c.type === 'tf' && c.level === 4)).toMatchObject({ ratio: 1, count: 4 });
    expect(g.find((c) => c.type === 'short' && c.level === 1)!.ratio).toBeNull();
  });
});

describe('xu hướng', () => {
  it('dưới 5 bài thì chưa kết luận', () => expect(scoreTrend([5, 6, 7, 8])).toBeNull());
  it('tăng đều, giảm đều', () => {
    const up = scoreTrend([5, 6, 7, 8, 9])!;
    expect(up.direction).toBe('up');
    expect(up.fitted[0]).toBeCloseTo(5);
    expect(up.fitted[4]).toBeCloseTo(9);
    expect(scoreTrend([9, 8, 7, 6, 5])!.direction).toBe('down');
  });
  it('dao động ngẫu nhiên hoặc điểm bằng nhau thì không kết luận tăng giảm', () => {
    expect(scoreTrend([7, 4, 8, 5, 7, 5, 8])!.direction).toBe('flat');
    expect(scoreTrend([7, 7, 7, 7, 7])!.direction).toBe('flat');
  });
  it('chỉ dùng 12 bài gần nhất, đường xu hướng nằm trong thang 10', () => {
    const t = scoreTrend([...Array(20).fill(0), ...Array(12).fill(8)])!;
    expect(t.from).toBe(20);
    expect(t.fitted).toHaveLength(12);
    expect(t.fitted[0]).toBeCloseTo(8);
    for (const v of scoreTrend([0, 0, 0, 10, 10, 10])!.fitted) expect(v >= 0 && v <= 10).toBe(true);
  });
});

describe('lịch học và cảnh báo', () => {
  it('tuần bắt đầu Thứ hai, ngày hôm nay nằm ở tuần cuối', () => {
    const cal = studyCalendar(data, 4);
    expect(cal).toHaveLength(4);
    expect(cal[3]![0]!.date).toBe('2026-12-21');
    expect(cal[3]![4]).toEqual({ date: '2026-12-25', attempts: 0, sessions: 1, future: false });
    expect(cal[3]![5]!.future).toBe(true);
    expect(cal[3]![3]!.attempts).toBe(1);
  });
  it('cảnh báo đúng dấu hiệu', () => {
    const r: ClassRow = { studentId: 's', studentName: 'A', scores: [8, 8, 8, 5, 4, 5], overdue: 1, pending: 0, lastSubmittedAt: ago(20), weakTopic: null };
    expect(studentAlerts(r, Date.parse(asOf))).toEqual(['overdue', 'falling', 'low', 'idle']);
    expect(studentAlerts({ ...r, scores: [8, 8], overdue: 0, lastSubmittedAt: ago(1) }, Date.parse(asOf))).toEqual([]);
  });
});
