import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { Retry, makeRng } from '../src/generator/core';
import { GRADES, TEMPLATES, generateQuestions, makeQuestion, subtopicsOf } from '../src/generator';
import { splitContent, type QuestionType } from '../src';

const N = 60;
const name = (i: number) => `${TEMPLATES[i]!.topic} / ${TEMPLATES[i]!.subtopic} / ${TEMPLATES[i]!.type} (${i})`;

describe('bộ sinh câu hỏi', () => {
  it('đáp án khớp với cách tính thứ hai ở mọi khuôn', () => {
    const bad = new Set<string>();
    const poor = new Set<string>();
    TEMPLATES.forEach((t, i) => {
      const r = makeRng(1000 + i);
      let good = 0;
      for (let k = 0; k < N * 4; k++)
        try {
          if (!t.make(r).ok) bad.add(name(i));
          good++;
        } catch (e) {
          if (!(e instanceof Retry)) throw e;
        }
      if (good < 8) poor.add(`${name(i)}: ${good}`);
    });
    expect([...bad]).toEqual([]);
    expect([...poor]).toEqual([]);
  });

  it('công thức hợp lệ, không có số hỏng, không còn mã chưa thay', () => {
    const errs = new Set<string>();
    TEMPLATES.forEach((t, i) => {
      const r = makeRng(7 + i);
      for (let k = 0; k < N / 4; k++) {
        const q = makeQuestion(t, r);
        for (const s of [q.content, ...q.options, q.solution]) {
          if (/NaN|undefined|Infinity|\$\{|\+-|--|\+\+/.test(s)) errs.add(`${name(i)}: ${s.slice(0, 160)}`);
          for (const seg of splitContent(s))
            if (seg.kind === 'math')
              try {
                katex.renderToString(seg.value, { throwOnError: true, strict: false, displayMode: seg.display });
              } catch (e) {
                errs.add(`${name(i)}: ${(e as Error).message.slice(0, 160)}`);
              }
            else if (seg.kind === 'text' && /[\\$]/.test(seg.value)) errs.add(`${name(i)}: chữ thừa ${seg.value.slice(0, 100)}`);
        }
        if (q.type === 'mcq') expect(new Set(q.options).size).toBe(4);
      }
    });
    expect([...errs]).toEqual([]);
  });

  it('mỗi chủ đề có đủ ba dạng câu và ra được ít nhất 40 câu khác nhau', () => {
    const names = new Set(TEMPLATES.map((t) => t.topic));
    expect(new Set(GRADES.flatMap((g) => g.topics))).toEqual(names);
    const short: string[] = [];
    for (const topic of names) {
      const q = generateQuestions({ topic, counts: { mcq: 20, tf: 10, short: 10 }, seed: 5 });
      if (q.length < 40) short.push(`${topic}: ${["mcq","tf","short"].map((k) => q.filter((x) => x.type === k).length).join("/")}`);
      expect(new Set(q.map((x) => x.content)).size).toBe(q.length);
      expect(subtopicsOf(topic).length).toBeGreaterThan(1);
    }
    expect(short).toEqual([]);
  });

  it('đề thi thử đúng cấu trúc, trải nhiều chủ đề, cùng hạt giống ra cùng đề', () => {
    const counts: Record<QuestionType, number> = { mcq: 12, tf: 4, short: 6 };
    const a = generateQuestions({ topic: '', counts, seed: 1 });
    expect(a.map((q) => q.type).join()).toBe([...Array(12).fill('mcq'), ...Array(4).fill('tf'), ...Array(6).fill('short')].join());
    expect(new Set(a.slice(0, 12).map((q) => q.topic)).size).toBeGreaterThanOrEqual(10);
    expect(generateQuestions({ topic: '', counts, seed: 1 })).toEqual(a);
    expect(generateQuestions({ topic: '', counts, seed: 2 })).not.toEqual(a);
  });
});
