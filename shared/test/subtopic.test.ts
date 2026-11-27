import { describe, expect, it } from 'vitest';
import { parseExTest, validateQuestion } from '../src';

describe('dạng bài (subtopic)', () => {
  it('parseExTest đọc %[Dạng: ...] và %[Chủ đề: ...], mặc định lấy từ defaults', () => {
    const src = String.raw`\begin{ex}%[Chủ đề: Mặt cầu]%[Dạng: Tìm tâm và bán kính]
Tâm mặt cầu $x^2+y^2+z^2=1$ là
\choice{\True $O$}{$A$}{$B$}{$C$}
\end{ex}
\begin{ex}
Câu không ghi dạng.
\shortans{2}
\end{ex}`;
    const r = parseExTest(src, { topic: 'Oxyz', subtopic: 'Mặc định' });
    expect(r.errors).toEqual([]);
    expect(r.questions[0]!.input).toMatchObject({ topic: 'Mặt cầu', subtopic: 'Tìm tâm và bán kính' });
    expect(r.questions[1]!.input).toMatchObject({ topic: 'Oxyz', subtopic: 'Mặc định' });
  });

  it('validateQuestion: subtopic cắt khoảng trắng, mặc định rỗng, quá dài thì lỗi', () => {
    const base = { type: 'short', content: 'x', options: [], answer: { type: 'short', value: '1' }, solution: '', topic: 'T', level: 2, tags: [], figures: {} };
    const a = validateQuestion({ ...base, subtopic: '  Dạng A  ' });
    expect(a.ok && a.value.subtopic).toBe('Dạng A');
    const b = validateQuestion(base);
    expect(b.ok && b.value.subtopic).toBe('');
    expect(validateQuestion({ ...base, subtopic: 'x'.repeat(121) }).ok).toBe(false);
  });
});
