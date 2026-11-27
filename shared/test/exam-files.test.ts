/// <reference types="node" />
// Các đề trong thư mục exams/ phải nhập được vào web: parser ex_test đọc đủ câu, mọi câu hợp lệ.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseExTest, validateQuestion } from '../src';

const dir = join(__dirname, '..', '..', 'exams');
const files = readdirSync(dir).filter((f) => f.endsWith('.extest.tex'));

describe.each(files)('%s', (file) => {
  const src = readFileSync(join(dir, file), 'utf8');
  const web = JSON.parse(readFileSync(join(dir, file.replace('.extest.tex', '.web.json')), 'utf8')) as {
    questions: { type: string; answer: unknown; content: string }[];
  };
  const r = parseExTest(src);

  it('không lỗi, đủ số câu như file .web.json', () => {
    expect(r.errors).toEqual([]);
    expect(r.questions).toHaveLength(web.questions.length);
  });
  it('mọi câu qua validateQuestion và đáp án khớp file .web.json', () => {
    r.questions.forEach((q, i) => {
      const v = validateQuestion(q.input);
      expect(v.ok, `câu ${i + 1}: ${v.ok ? '' : v.errors.join('; ')}`).toBe(true);
      expect(q.input.answer).toEqual(web.questions[i]!.answer);
      expect(q.input.content).toBe(web.questions[i]!.content.trim());
    });
  });
});
