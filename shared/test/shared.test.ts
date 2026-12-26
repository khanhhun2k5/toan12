import { describe, expect, it } from 'vitest';
import {
  computeRewards,
  gradeExam,
  gradeQuestion,
  isValidShortAnswer,
  lastMonths,
  levelFromXp,
  parseExTest,
  sanitizeAnswer,
  shortEquals,
  splitContent,
  tikzHash,
  toExTest,
  validateExam,
  validateQuestion,
  validateSession,
  vnDate,
  type AnswerKey,
  isAnswered,
  isPartial,
} from '../src';

describe('chấm trắc nghiệm 4 phương án', () => {
  const key = { type: 'mcq', value: 'B' } as const;
  it('đúng được đủ điểm', () => {
    expect(gradeQuestion('q', key, { type: 'mcq', value: 'B' }, 0.25)).toMatchObject({ earned: 0.25, correct: true });
  });
  it('sai hoặc bỏ trống được 0', () => {
    expect(gradeQuestion('q', key, { type: 'mcq', value: 'A' }, 0.25).earned).toBe(0);
    expect(gradeQuestion('q', key, { type: 'mcq', value: null }, 0.25).earned).toBe(0);
    expect(gradeQuestion('q', key, undefined, 0.25).earned).toBe(0);
  });
  it('sai dạng câu trả lời được 0', () => {
    expect(gradeQuestion('q', key, { type: 'short', value: 'B' }, 0.25).earned).toBe(0);
  });
});

describe('chấm Đúng/Sai theo thang 0,1 / 0,25 / 0,5 / 1', () => {
  const key: AnswerKey = { type: 'tf', value: [true, false, true, false] };
  const cases: [Array<boolean | null>, number][] = [
    [[false, true, false, true], 0],
    [[true, true, false, true], 0.1],
    [[true, false, false, true], 0.25],
    [[true, false, true, true], 0.5],
    [[true, false, true, false], 1],
    [[null, null, null, null], 0],
    [[true, null, null, null], 0.1],
  ];
  for (const [ans, exp] of cases) {
    it(`${JSON.stringify(ans)} -> ${exp}`, () => {
      const r = gradeQuestion('q', key, { type: 'tf', value: ans as never }, 1);
      expect(r.earned).toBe(exp);
    });
  }
  it('điểm câu khác 1 thì nhân tỉ lệ', () => {
    expect(gradeQuestion('q', key, { type: 'tf', value: [true, false, null, null] }, 2).earned).toBe(0.5);
  });
});

describe('trả lời ngắn', () => {
  it('so sánh số: 0,5 = 0,50 = .5 không hợp lệ nhưng 0.5 hợp lệ', () => {
    expect(shortEquals('0,50', '0,5')).toBe(true);
    expect(shortEquals('0.5', '0,5')).toBe(true);
    expect(shortEquals('-1,5', '-1,5')).toBe(true);
    expect(shortEquals('1,5', '-1,5')).toBe(false);
    expect(shortEquals('', '0')).toBe(false);
  });
  it('kiểm tra 4 ô', () => {
    expect(isValidShortAnswer('-1,5')).toBe(true);
    expect(isValidShortAnswer('2026')).toBe(true);
    expect(isValidShortAnswer('12345')).toBe(false);
    expect(isValidShortAnswer('1-2')).toBe(false);
    expect(isValidShortAnswer('1,2,')).toBe(false);
    expect(isValidShortAnswer('1,')).toBe(false);
    expect(isValidShortAnswer('-')).toBe(false);
    expect(isValidShortAnswer('a1')).toBe(false);
  });
  it('sanitize cắt 4 ký tự và loại ký tự lạ', () => {
    expect(sanitizeAnswer('short', { value: '12345' })).toEqual({ type: 'short', value: '1234' });
    expect(sanitizeAnswer('short', { value: 'x' })).toEqual({ type: 'short', value: null });
    expect(sanitizeAnswer('mcq', { value: 'E' })).toEqual({ type: 'mcq', value: null });
    expect(sanitizeAnswer('tf', { value: [true, 'x', false] })).toEqual({ type: 'tf', value: [true, null, false, null] });
    expect(sanitizeAnswer('tf', null)).toEqual({ type: 'tf', value: [null, null, null, null] });
  });
});

describe('chấm cả đề thang 10', () => {
  it('đề rỗng không chia cho 0', () => {
    expect(gradeExam([], {}).score10).toBe(0);
  });
  it('12 mcq + 4 tf + 6 short = 10 điểm', () => {
    const items = [
      ...Array.from({ length: 12 }, (_, i) => ({ questionId: 'm' + i, key: { type: 'mcq', value: 'A' } as const, points: 0.25 })),
      ...Array.from({ length: 4 }, (_, i) => ({ questionId: 't' + i, key: { type: 'tf', value: [true, true, true, true] } as AnswerKey, points: 1 })),
      ...Array.from({ length: 6 }, (_, i) => ({ questionId: 's' + i, key: { type: 'short', value: '3' } as const, points: 0.5 })),
    ];
    const answers = Object.fromEntries(
      items.map((it) => [it.questionId, it.key.type === 'tf' ? { type: 'tf', value: it.key.value } : { type: it.key.type, value: it.key.value }]),
    );
    const r = gradeExam(items, answers as never);
    expect(r.maxScore).toBe(10);
    expect(r.score10).toBe(10);
  });
});

describe('tách nội dung LaTeX', () => {
  it('chữ + công thức inline + display', () => {
    const s = splitContent('Cho $f(x)=x^2$ và $$\\int_0^1 f$$ xong');
    expect(s.map((x) => x.kind)).toEqual(['text', 'math', 'text', 'math', 'text']);
    expect(s[3]).toMatchObject({ display: true, value: '\\int_0^1 f' });
  });
  it('\\$ là ký tự đô la', () => {
    const s = splitContent('Giá 5\\$ và $x$');
    expect(s[0]).toEqual({ kind: 'text', value: 'Giá 5$ và ' });
  });
  it('dấu $ không đóng giữ nguyên là chữ', () => {
    expect(splitContent('a $b')).toEqual([{ kind: 'text', value: 'a $b' }]);
  });
  it('tách tikz và hash ổn định khi khác khoảng trắng / chú thích', () => {
    const a = '\\begin{tikzpicture}\n\\draw (0,0)--(1,1);\n\\end{tikzpicture}';
    const b = '\\begin{tikzpicture}\n   \\draw (0,0)--(1,1); % ghi chú\n\n\\end{tikzpicture}';
    expect(tikzHash(a)).toBe(tikzHash(b));
    const s = splitContent('Hình: ' + a + ' hết');
    expect(s.map((x) => x.kind)).toEqual(['text', 'tikz', 'text']);
  });
  it('\\[ \\] và \\( \\)', () => {
    expect(splitContent('\\(a\\) \\[b\\]').filter((x) => x.kind === 'math')).toHaveLength(2);
  });
});

describe('parser ex_test', () => {
  const src = String.raw`
\begin{ex}%[Mức độ: 1] [chủ đề: Đạo hàm]
Đạo hàm của $y=x^2$ là
\choice
{$x$}
{\True $2x$}
{$x^2$}
{$2$}
\loigiai{Ta có $y'=2x$.}
\end{ex}

\begin{ex}
Cho hàm số $f(x)=x^3-3x$. Xét tính đúng sai:
\choiceTF
{\True $f'(x)=3x^2-3$}
{Hàm số đồng biến trên $\mathbb{R}$}
{\True $f(1)=-2$}
{$f$ có 3 cực trị}
\end{ex}

\begin{ex}
Tính $\int_0^1 3x^2\,dx$.
\shortans{1}
\loigiai{Bằng $1$.}
\end{ex}

\begin{ex}
Câu lỗi
\choice{a}{b}{c}{d}
\end{ex}

\begin{ex}
Câu có ngoặc lồng $\frac{1}{\sqrt{2}}$
\choice{\True $\left\{1\right\}$}{b}{c}{d}
\end{ex}
`;
  const r = parseExTest(src);
  it('đọc 4 câu hợp lệ, 1 lỗi', () => {
    expect(r.questions).toHaveLength(4);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]!.index).toBe(4);
  });
  it('mcq: đáp án, lời giải, mức độ, chủ đề', () => {
    const q = r.questions[0]!.input;
    expect(q.type).toBe('mcq');
    expect(q.answer).toEqual({ type: 'mcq', value: 'B' });
    expect(q.options[1]).toBe('$2x$');
    expect(q.solution).toBe("Ta có $y'=2x$.");
    expect(q.level).toBe(1);
    expect(q.topic).toBe('Đạo hàm');
    expect(q.content).toBe('Đạo hàm của $y=x^2$ là');
  });
  it('tf: 4 mệnh đề, cảnh báo thiếu lời giải', () => {
    const q = r.questions[1]!;
    expect(q.input.answer).toEqual({ type: 'tf', value: [true, false, true, false] });
    expect(q.warnings).toContain('Chưa có lời giải.');
  });
  it('short', () => {
    expect(r.questions[2]!.input.answer).toEqual({ type: 'short', value: '1' });
  });
  it('ngoặc lồng và \\{ \\}', () => {
    expect(r.questions[3]!.input.options[0]).toBe('$\\left\\{1\\right\\}$');
  });
  it('xuất ngược ra ex_test rồi đọc lại giống nhau', () => {
    for (const q of r.questions) {
      const again = parseExTest(toExTest(q.input)).questions[0]!.input;
      expect(again.answer).toEqual(q.input.answer);
      expect(again.options).toEqual(q.input.options);
      expect(again.content).toBe(q.input.content);
    }
  });
  it('văn bản không có ex báo lỗi', () => {
    expect(parseExTest('xin chào').errors).toHaveLength(1);
    expect(parseExTest('').errors).toHaveLength(0);
  });
  it('short answer không điền được 4 ô thì báo lỗi', () => {
    expect(parseExTest('\\begin{ex}\nA\n\\shortans{12345}\n\\end{ex}').errors).toHaveLength(1);
  });
});

describe('khích lệ', () => {
  it('cấp độ', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, xpToNext: 100 });
    expect(levelFromXp(100)).toEqual({ level: 2, xpToNext: 150 });
    expect(levelFromXp(260)).toEqual({ level: 3, xpToNext: 190 });
  });
  it('chuỗi đúng hạn reset khi nộp trễ, huy hiệu', () => {
    const mk = (i: number, late: boolean, score10 = 6) => ({
      attemptId: 'a' + i,
      kind: 'homework' as const,
      submittedAt: new Date(Date.UTC(2026, 0, i + 1, 12)).toISOString(),
      dueAt: new Date(Date.UTC(2026, 0, i + 1, late ? 11 : 13)).toISOString(),
      score10,
      correctByType: {},
    });
    const r = computeRewards([mk(0, false), mk(1, false), mk(2, false), mk(3, true), mk(4, false, 10)]);
    expect(r.streak).toBe(1);
    const ids = r.badges.map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(['first_submit', 'streak_3', 'perfect_10', 'comeback']));
    expect(ids).not.toContain('streak_7');
    expect(computeRewards([]).xp).toBe(0);
  });
});

describe('ngày tháng & kiểm tra đầu vào', () => {
  it('giờ VN', () => {
    expect(vnDate(new Date('2026-11-25T18:30:00Z'))).toBe('2026-11-26');
  });
  it('lastMonths qua năm', () => {
    expect(lastMonths('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });
  it('validateQuestion', () => {
    const ok = validateQuestion({
      type: 'short', content: ' x ', options: ['bỏ'], answer: { type: 'short', value: '-1,5' }, solution: '', topic: 'Tích phân', level: 3, tags: ['a', 'a', ' '], figures: {},
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.value.options).toEqual([]);
      expect(ok.value.tags).toEqual(['a']);
    }
    const bad = validateQuestion({ type: 'mcq', content: '', options: ['a'], answer: { type: 'mcq', value: 'E' }, level: 9 });
    expect(bad.ok).toBe(false);
    const badFig = validateQuestion({
      type: 'mcq', content: 'x', options: ['a', 'b', 'c', 'd'], answer: { type: 'mcq', value: 'A' }, level: 1, figures: { tz00000000: '<script>' },
    });
    expect(badFig.ok).toBe(false);
  });
  it('validateExam bắt câu trùng và điểm sai', () => {
    const r = validateExam({ title: 'Đề', questions: [{ questionId: 'a', points: 1 }, { questionId: 'a', points: 0 }] });
    expect(r.ok).toBe(false);
  });
  it('validateSession', () => {
    expect(validateSession({ studentId: 's', date: '2026-02-30' }).ok).toBe(false);
    const r = validateSession({ studentId: 's', date: '2026-02-28', startTime: '19:30', durationMin: 90 });
    expect(r.ok && r.value.status).toBe('done');
  });
});

import { searchNormalize, toFtsQuery, matchesSearch } from '../src';
describe('tìm kiếm tiếng Việt', () => {
  it('bỏ dấu và đ', () => {
    expect(searchNormalize('Đạo hàm  của HÀM SỐ $x^2$')).toBe('dao ham cua ham so x 2');
  });
  it('FTS query an toàn với ký tự đặc biệt', () => {
    expect(toFtsQuery('đạo hà" OR *')).toBe('"dao"* "ha"* "or"*');
    expect(toFtsQuery('  $$ ')).toBeNull();
  });
  it('lọc client', () => {
    expect(matchesSearch('Học sinh Đức', 'duc hoc')).toBe(true);
    expect(matchesSearch('Học sinh Đức', 'minh')).toBe(false);
    expect(matchesSearch('abc', '')).toBe(true);
  });
});

describe('hồi quy sau review', () => {
  it('nội dung viết cùng dòng với begin ex không bị mất', () => {
    const r = parseExTest(String.raw`\begin{ex} Cho hàm số $y=x^2$. Tính $y'(1)$.
\shortans{2}
\end{ex}`);
    expect(r.errors).toHaveLength(0);
    expect(r.questions[0]!.input.content).toBe("Cho hàm số $y=x^2$. Tính $y'(1)$.");
  });
  it('header %[...] vẫn đọc mức độ, câu một dòng vẫn chạy', () => {
    const r = parseExTest(String.raw`\begin{ex}%[Mức độ: 3]
Câu A \choice{\True 1}{2}{3}{4}\end{ex}`);
    expect(r.questions[0]!.input.level).toBe(3);
    expect(r.questions[0]!.input.content).toBe('Câu A');
  });
  it('xuống dòng \\ trước $ và [ không phá công thức', () => {
    const s = splitContent(String.raw`A. $1$\\$2$`);
    expect(s.filter((x) => x.kind === 'math').map((x) => (x as { value: string }).value)).toEqual(['1', '2']);
    const s2 = splitContent(String.raw`Dòng 1\\[4pt] Dòng 2 \[x^2\]`);
    expect(s2.filter((x) => x.kind === 'math')).toEqual([{ kind: 'math', display: true, value: 'x^2' }]);
  });
  it('validateExam với phần tử null trả lỗi thay vì ném', () => {
    expect(validateExam({ title: 'x', questions: [null] }).ok).toBe(false);
  });
});

describe('câu đã làm xong', () => {
  it('đúng/sai phải chọn đủ bốn mệnh đề', () => {
    const tf = (...value: (boolean | null)[]) => ({ type: 'tf' as const, value: value as [boolean | null, boolean | null, boolean | null, boolean | null] });
    expect([isAnswered(tf(true, null, false, true)), isPartial(tf(true, null, false, true))]).toEqual([false, true]);
    expect([isAnswered(tf(true, false, false, true)), isPartial(tf(true, false, false, true))]).toEqual([true, false]);
    expect([isAnswered(tf(null, null, null, null)), isPartial(tf(null, null, null, null))]).toEqual([false, false]);
    expect(isAnswered({ type: 'mcq', value: 'A' })).toBe(true);
    expect(isPartial(undefined)).toBe(false);
  });
});
