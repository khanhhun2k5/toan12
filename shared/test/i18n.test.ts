/// <reference types="node" />
// Bản tiếng Anh phải đủ: mọi câu trong t(...) của giao diện và shared, mọi thông báo của backend, mọi chủ đề và dạng bài.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it } from 'vitest';
import { formatVnd, monthLabel, setLanguage, t, tMsg } from '../src';
import { EN } from '../src/locales/en';
import { GRADES, TEMPLATES } from '../src/generator';

const root = join(__dirname, '..', '..');
const VN = /[À-ỹ]/;
const sources = (dir: string) =>
  (readdirSync(join(root, dir), { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => ts.createSourceFile(f, readFileSync(join(root, dir, f), 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));

function walk(files: ts.SourceFile[], visit: (n: ts.Node) => void) {
  const go = (n: ts.Node) => {
    visit(n);
    ts.forEachChild(n, go);
  };
  files.forEach(go);
}
const slots = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();

afterEach(() => setLanguage('vi'));

describe('từ điển tiếng Anh', () => {
  it('có đủ mọi câu gọi qua t()', () => {
    const missing: string[] = [];
    walk([...sources('frontend/src'), ...sources('shared/src')], (n) => {
      if (!ts.isCallExpression(n) || n.expression.getText() !== 't') return;
      const arg = n.arguments[0];
      if (arg && ts.isStringLiteralLike(arg) && VN.test(arg.text) && EN.ui[arg.text.trim()] === undefined) missing.push(arg.text);
    });
    expect(missing).toEqual([]);
  });

  it('có đủ thông báo lỗi của backend', () => {
    const missing: string[] = [];
    walk(sources('backend/src'), (n) => {
      if (!ts.isCallExpression(n) || !/^(badRequest|unauthorized|forbidden|notFound|conflict)$/.test(n.expression.getText())) return;
      const arg = n.arguments[0];
      if (arg && ts.isStringLiteralLike(arg) && EN.server[arg.text] === undefined && EN.ui[arg.text] === undefined) missing.push(arg.text);
    });
    expect(missing).toEqual([]);
  });

  it('có đủ tên chủ đề và dạng bài', () => {
    const names = [...GRADES.flatMap((g) => [g.grade, ...g.topics]), ...TEMPLATES.map((x) => x.subtopic)];
    expect([...new Set(names)].filter((n) => EN.ui[n] === undefined)).toEqual([]);
  });

  it('giữ đúng các chỗ điền số liệu và không còn chữ Việt', () => {
    for (const [k, v] of [...Object.entries(EN.ui), ...Object.entries(EN.server)]) {
      expect(slots(v), k).toBe(slots(k));
      expect(v.trim(), k).not.toBe('');
      expect(VN.test(v.replace(/[×²]/g, '')), k).toBe(false);
    }
  });
});

describe('t và tMsg', () => {
  it('tiếng Việt giữ nguyên câu', () => {
    expect(t('Đã nộp')).toBe('Đã nộp');
    expect(t('{0} câu', 3)).toBe('3 câu');
    expect(tMsg('Không tìm thấy đề.')).toBe('Không tìm thấy đề.');
    expect(monthLabel('2026-05', true)).toBe('tháng 5/2026');
  });

  it('tiếng Anh có số nhiều, khoảng trắng và thông báo ghép số', () => {
    setLanguage('en', EN);
    expect(t('{0} câu', 1)).toBe('1 question');
    expect(t('{0} câu', 3)).toBe('3 questions');
    expect(t(' Đã nộp ')).toBe(' Submitted ');
    expect(t('Tên riêng của gia sư')).toBe('Tên riêng của gia sư');
    expect(tMsg('Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 1 phút.')).toBe('Too many failed logins. Please try again in 1 minute.');
    expect(tMsg('Câu 2: Nội dung quá dài.')).toBe('Question 2: The content is too long.');
    expect(tMsg('Ghi chú quá dài.')).toBe('Notes: too long.');
    expect(monthLabel('2026-05', true)).toBe('May 2026');
    expect(formatVnd(200000)).toBe('200,000đ');
  });
});
