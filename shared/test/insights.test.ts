import { describe, expect, it } from 'vitest';
import { BADGES, BADGE_FAMILIES, computeRewards, scoreBins, scoreSummary, solutionLines, workspaceLines, type SubmissionFact } from '../src';

const fact = (i: number, over: Partial<SubmissionFact> = {}): SubmissionFact => ({
  attemptId: `a${i}`,
  kind: 'homework',
  submittedAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
  dueAt: new Date(Date.UTC(2026, 0, 1 + i, 5)).toISOString(),
  score10: 6,
  correctByType: { mcq: 0, tf: 0, short: 0 },
  ...over,
});
const ids = (f: SubmissionFact[]) => computeRewards(f).badges.map((b) => b.id);

describe('thành tựu', () => {
  it('mỗi nhóm có mốc và bậc tăng dần, mã không trùng', () => {
    for (const f of BADGE_FAMILIES)
      f.badges.slice(1).forEach((b, i) => {
        expect(b.goal).toBeGreaterThan(f.badges[i]!.goal);
        expect(b.tier).toBeGreaterThanOrEqual(f.badges[i]!.tier);
      });
    expect(Object.keys(BADGES)).toHaveLength(BADGE_FAMILIES.reduce((s, f) => s + f.badges.length, 0));
  });
  it('hơn 140 thành tựu, mã chữ thường không trùng', () => {
    const all = BADGE_FAMILIES.flatMap((f) => f.badges.map((b) => b.id));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThan(140);
    expect(BADGE_FAMILIES.at(-1)!.id).toBe('collect');
  });
  it('ngày giờ tính theo Việt Nam, tuần bắt đầu thứ Hai', () => {
    const on = (iso: string, i = 0) => fact(i, { submittedAt: iso, dueAt: null });
    // 23:30 UTC thứ Sáu 02/01/2026 là 6:30 sáng thứ Bảy 03/01 ở Việt Nam
    const a = computeRewards([on('2026-01-02T23:30:00Z')]).best;
    expect(a).toMatchObject({ weekend: 1, morning: 1, days: 1, weeks: 1, ontime: 0 });
    // Chủ nhật 04/01 và thứ Hai 05/01 thuộc hai tuần liền nhau; nghỉ một tuần thì chuỗi tính lại
    expect(computeRewards([on('2026-01-04T05:00:00Z'), on('2026-01-05T05:00:00Z', 1), on('2026-01-20T05:00:00Z', 2)]).best).toMatchObject({ weeks: 2, days: 3 });
    expect(computeRewards([5, 6, 7].map((d, i) => on(`2026-01-0${d}T05:00:00Z`, i))).best.busyweek).toBe(1);
  });
  it('trung bình 5 bài, kỷ lục, đứng dậy, tăng liên tiếp', () => {
    const b = computeRewards([4, 7, 8, 9, 9.5].map((s, i) => fact(i, { score10: s }))).best;
    expect(b).toMatchObject({ average: 7.5, record: 4, rebound: 1, rise: 4, steady: 4, nine: 2, good: 3 });
    expect(computeRewards([9, 9, 9, 9].map((s, i) => fact(i, { score10: s }))).best).toMatchObject({ average: 0, record: 0, rise: 0 });
  });
  it('mức độ, chủ đề, bộ sưu tập', () => {
    const list = Array.from({ length: 12 }, (_, i) => fact(i, { score10: 10, correctByType: { mcq: 12 }, correctByLevel: { 1: 5, 2: 3, 3: 3, 4: 1 }, topics: [`T${i}`, 'T0'] }));
    const r = computeRewards(list);
    expect(r.best).toMatchObject({ basic: 96, hard: 48, expert: 12, topics: 12, bigtest: 12, correct: 144 });
    expect(r.best.collect).toBeGreaterThanOrEqual(25);
    expect(r.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['collect_10', 'collect_25', 'topics_10', 'expert_10']));
  });
  it('đạt đúng mốc, đúng bài, không sớm hơn', () => {
    const list = Array.from({ length: 15 }, (_, i) => fact(i));
    expect(ids(list.slice(0, 14))).not.toContain('streak_15');
    expect(computeRewards(list).badges.find((b) => b.id === 'streak_15')!.attemptId).toBe('a14');
    expect(ids(list)).toContain('ten_homeworks');
  });
  it('chuỗi điểm cao đứt khi có bài dưới 8, số tốt nhất vẫn giữ', () => {
    const r = computeRewards([9, 8, 7.9, 8, 9, 10].map((s, i) => fact(i, { score10: s })));
    expect(r.best.form).toBe(3);
    expect(r.badges.map((b) => b.id)).toContain('form_3');
    expect(r.badges.map((b) => b.id)).not.toContain('form_5');
  });
  it('mức tăng điểm không hụt mốc vì sai số số thực', () => {
    expect(ids([fact(0, { score10: 5.2 }), fact(1, { score10: 7.2 })])).toContain('comeback');
    expect(ids([fact(0, { score10: 5.21 }), fact(1, { score10: 7.2 })])).not.toContain('comeback');
  });
});

describe('phân phối điểm', () => {
  it('số đặc trưng theo cách tính của sách Toán', () => {
    // n lẻ: bỏ trung vị khi chia nửa
    expect(scoreSummary([2, 4, 4, 5, 7, 8, 10])).toMatchObject({ count: 7, median: 5, q1: 4, q3: 8, min: 2, max: 10, range: 8, iqr: 4, passed: 2 });
    const even = scoreSummary([1, 3, 5, 7])!;
    expect(even).toMatchObject({ mean: 4, median: 4, q1: 2, q3: 6 });
    expect(even.sd).toBeCloseTo(Math.sqrt(5));
  });
  it('một bài và không có bài', () => {
    expect(scoreSummary([])).toBeNull();
    expect(scoreSummary([7])).toMatchObject({ median: 7, q1: 7, q3: 7, sd: 0, iqr: 0 });
  });
  it('chia nhóm: biên dưới thuộc nhóm, điểm 10 vào nhóm cuối', () => {
    expect(scoreBins([0, 0.99, 8, 9, 10])).toEqual([2, 0, 0, 0, 0, 0, 0, 0, 1, 2]);
  });
});

describe('ô chừa chỗ làm bài', () => {
  it('không có lời giải thì theo mức độ', () => {
    const n = ([1, 2, 3, 4] as const).map((level) => workspaceLines({ type: 'mcq', level }));
    expect(n).toEqual([...n].sort((a, b) => a - b));
    expect(new Set(n).size).toBe(4);
  });
  it('lời giải dài hơn thì ô dài hơn, có trần', () => {
    const step = 'Ta có $y\' = 3x^2 - 6x$, cho $y\' = 0$ được hai nghiệm.\n\n';
    const w = (k: number) => workspaceLines({ type: 'short', level: 2, solution: step.repeat(k) });
    expect(w(12)).toBeGreaterThan(w(6));
    expect(w(200)).toBe(w(400));
  });
  it('lời giải vắn tắt vẫn chừa chỗ theo mức độ', () => {
    expect(workspaceLines({ type: 'short', level: 4, solution: 'Đáp số 5.' })).toBeGreaterThan(workspaceLines({ type: 'short', level: 1, solution: 'Đáp số 5.' }));
  });
  it('đếm từng dòng của công thức nhiều dòng và hình vẽ', () => {
    expect(solutionLines(String.raw`$$\begin{aligned} a &= 1 \\ b &= 2 \\ c &= 3 \end{aligned}$$`)).toBe(3);
    expect(solutionLines(String.raw`\begin{tikzpicture}\draw (0,0)--(1,1);\end{tikzpicture}`)).toBeGreaterThan(3);
  });
});
