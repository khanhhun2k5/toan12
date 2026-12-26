import { describe, expect, it } from 'vitest';
import { DEFAULT_TEACHING_DAYS as D, addDays, nearestTeachingDate, parseTeachingDays, planOf, usualSlot, weekdayOf, weeksOf } from '../src';

describe('lịch dạy cố định', () => {
  it('thứ, cộng ngày, tuần bắt đầu từ Thứ hai', () => {
    expect(weekdayOf('2026-12-21')).toBe(1);
    expect(weekdayOf('2026-12-27')).toBe(7);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    const w = weeksOf('2026-12');
    expect(w[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(w).toHaveLength(5);
  });
  it('ngày dạy gần nhất', () => {
    expect(nearestTeachingDate(D, '2026-12-25')).toBe('2026-12-28');
    expect(nearestTeachingDate(D, '2026-12-25', -1)).toBe('2026-12-24');
    expect(nearestTeachingDate(D, '2026-12-24')).toBe('2026-12-24');
    expect(nearestTeachingDate([], '2026-12-25')).toBeNull();
  });
  it('chưa ghi, sắp tới, quá cũ thì không nhắc', () => {
    const busy = new Set(['2026-12-21']);
    const at = (d: string) => planOf(D, busy, d, '2026-12-25');
    expect(at('2026-12-21')).toBeNull();
    expect(at('2026-12-24')).toBe('missing');
    expect(at('2026-12-28')).toBe('planned');
    expect(at('2026-12-03')).toBeNull();
    expect(at('2026-12-26')).toBeNull();
  });
  it('giờ học quen: ưu tiên cùng thứ, không lấy buổi sau ngày đang ghi', () => {
    const s = (date: string, startTime: string | null, studentId = 'an', durationMin = 90) => ({ studentId, date, startTime, durationMin });
    const list = [s('2026-12-17', '17:30'), s('2026-12-21', '18:00', 'an', 120), s('2026-12-24', '20:00'), s('2026-12-24', '08:00', 'chi'), s('2026-12-10', null)];
    expect(usualSlot(list, 'an', '2026-12-28')).toEqual({ startTime: '18:00', durationMin: 120 });
    expect(usualSlot(list, 'an', '2026-12-23')).toEqual({ startTime: '18:00', durationMin: 120 });
    expect(usualSlot(list, 'an', '2026-12-18')).toEqual({ startTime: '17:30', durationMin: 90 });
    expect(usualSlot(list, 'an', '2026-12-12')).toBeNull();
    expect(usualSlot(list, 'dung', '2026-12-28')).toBeNull();
  });
  it('kiểm tra dữ liệu', () => {
    expect(parseTeachingDays([{ day: 4, time: '19:00' }, { day: 1 }])).toEqual([{ day: 1, time: null }, { day: 4, time: '19:00' }]);
    expect(parseTeachingDays([])).toEqual([]);
    for (const bad of [null, [{ day: 0 }], [{ day: 8 }], [{ day: 1 }, { day: 1 }], [{ day: 1, time: '7:00 PM' }], [{ day: 1, time: '24:00' }], ['1']]) expect(parseTeachingDays(bad)).toBeNull();
  });
});
