/// <reference types="node" />
// Câu mẫu trong prompt phải tự nhập được vào trang Nhập, và tài liệu phải khớp với prompt mà website tạo ra.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseExTest, validateQuestion } from '../src';
import { subtopicsOf } from '../src/generator';
import { PROMPT_SAMPLES, buildPrompt } from '../src/prompts';

const doc = join(__dirname, '..', '..', 'docs', 'PROMPT-SINH-DE.md');

describe('prompt sinh đề', () => {
  it('câu mẫu đọc được, đúng dạng câu, đúng tên chủ đề và dạng bài', () => {
    for (const [type, src] of Object.entries(PROMPT_SAMPLES)) {
      const { questions, errors } = parseExTest(src);
      expect(errors).toEqual([]);
      const q = questions[0]!;
      expect(q.warnings).toEqual([]);
      expect(validateQuestion(q.input).ok).toBe(true);
      expect(q.input.type).toBe(type);
      expect(subtopicsOf(q.input.topic)).toContain(q.input.subtopic);
    }
    expect(parseExTest(PROMPT_SAMPLES.mcq).questions[0]!.input).toMatchObject({ level: 1, answer: { value: 'B' } });
    expect(parseExTest(PROMPT_SAMPLES.tf).questions[0]!.input).toMatchObject({ level: 3, answer: { value: [true, false, true, false] } });
    expect(parseExTest(PROMPT_SAMPLES.short).questions[0]!.input).toMatchObject({ level: 2, answer: { value: '0,25' } });
  });

  it('chỉ đưa vào các dạng câu được yêu cầu', () => {
    const exam = buildPrompt({ kind: 'exam', counts: { mcq: 3, tf: 0, short: 2 } });
    expect(exam).toContain('tổng 5 câu');
    expect(exam).not.toContain('\\choiceTF');
    const one = buildPrompt({ kind: 'question', type: 'short', topic: 'Đạo hàm', subtopic: 'Tiếp tuyến', level: 3, notes: 'số nguyên' });
    expect(one).toContain('đúng 1 câu trả lời ngắn');
    expect(one).toContain('- Dạng bài: Tiếp tuyến.');
    expect(one).toContain('Mức độ: 3 (vận dụng)');
    expect(one).toContain('Yêu cầu thêm: số nguyên');
    expect(one).not.toContain('\\choice');
  });

  // Đổi prompt xong thì chạy: UPDATE_DOCS=1 npx vitest run test/prompts.test.ts
  it('tài liệu khớp với prompt của website', () => {
    const fill = (md: string) =>
      [buildPrompt({ kind: 'exam' }), buildPrompt({ kind: 'question' })].reduce(
        (s, p, i) => s.replace(new RegExp(`(<!-- prompt-${i + 1} -->\\n)[\\s\\S]*?(<!-- /prompt-${i + 1} -->)`), (_, a: string, b: string) => `${a}\`\`\`text\n${p}\n\`\`\`\n${b}`),
        md,
      );
    const md = readFileSync(doc, 'utf8').replace(/\r\n/g, '\n');
    if (process.env.UPDATE_DOCS) writeFileSync(doc, fill(md));
    else expect(md).toBe(fill(md));
  });
});
