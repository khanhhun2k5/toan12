// Mọi nút trong bộ gõ công thức phải hiện được trên màn hình (KaTeX), bản in font khác (Temml) và lưu rồi mở lại không đổi.
import katex from 'katex';
import temml from 'temml';
import { describe, expect, it } from 'vitest';
import { PALETTE } from '../../frontend/src/features/question-editor/palette';
import { parseRich, serializeRich } from '../src';

const items = PALETTE.flatMap((g) => g.items);
const filled = (s: string) => s.replace(/#[@?0]/g, 'x');

describe('bảng công thức', () => {
  it('hiện được bằng KaTeX và Temml', () => {
    const bad: string[] = [];
    for (const it of items)
      for (const tex of [it.show, filled(it.insert.startsWith('^') ? 'x' + it.insert : it.insert)])
        try {
          katex.renderToString(tex, { throwOnError: true, strict: 'ignore', trust: false });
          temml.renderToString(tex, { throwOnError: true, trust: false });
        } catch (e) {
          bad.push(`${it.label}: ${(e as Error).message}`);
        }
    expect(bad).toEqual([]);
  });

  it('lưu rồi mở lại giữ nguyên công thức', () => {
    for (const it of items) {
      const tex = filled(it.insert).trim();
      expect(parseRich(serializeRich([{ t: 'math', tex, display: false }])), it.label).toEqual([{ t: 'math', tex, display: false }]);
    }
  });

  it('một tên chỉ dùng cho một mẫu, không lặp trong nhóm', () => {
    const byLabel = new Map<string, string>();
    for (const g of PALETTE) {
      expect(new Set(g.items.map((x) => x.label)).size, g.group).toBe(g.items.length);
      for (const it of g.items) {
        expect(byLabel.get(it.label) ?? it.insert, it.label).toBe(it.insert);
        byLabel.set(it.label, it.insert);
      }
    }
    expect(byLabel.size).toBeGreaterThan(150);
  });
});
