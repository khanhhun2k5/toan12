// Test đơn vị các helper thuần: id, mật khẩu, trạng thái bài giao, adapter D1.
import { describe, expect, it } from 'vitest';
import { newId } from '../src/lib/ids';
import { safeEqual } from '../src/lib/http';
import { hashPassword, verifyPassword } from '../src/lib/password';
import { computeStatus } from '../src/services/assignmentStatus';
import { createEnv } from './helpers';

describe('newId', () => {
  it('dài 16 ký tự base36 và không trùng', () => {
    const ids = new Set(Array.from({ length: 500 }, () => newId()));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^[0-9a-z]{16}$/);
  });
});

describe('password', () => {
  it('băm đúng định dạng, xác minh đúng/sai, hash hỏng không ném lỗi', async () => {
    const h = await hashPassword('mật khẩu 123');
    expect(h).toMatch(/^pbkdf2\$100000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await verifyPassword('mật khẩu 123', h)).toBe(true);
    expect(await verifyPassword('sai', h)).toBe(false);
    expect(await verifyPassword('x', 'rác')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2$999999999$AA==$AA==')).toBe(false);
    expect(await hashPassword('a')).not.toBe(await hashPassword('a')); // salt ngẫu nhiên
  });
  it('safeEqual', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', '')).toBe(true);
  });
});

describe('computeStatus', () => {
  const now = new Date('2026-11-10T00:00:00Z');
  const past = '2026-11-09T00:00:00.000Z';
  const future = '2026-11-12T00:00:00.000Z';
  it('chưa làm: pending / overdue / không hạn', () => {
    expect(computeStatus({ dueAt: future, attemptId: null, submittedAt: null }, now)).toBe('pending');
    expect(computeStatus({ dueAt: past, attemptId: null, submittedAt: null }, now)).toBe('overdue');
    expect(computeStatus({ dueAt: null, attemptId: null, submittedAt: null }, now)).toBe('pending');
  });
  it('đang làm dở: in_progress / overdue', () => {
    expect(computeStatus({ dueAt: future, attemptId: 'a', submittedAt: null }, now)).toBe('in_progress');
    expect(computeStatus({ dueAt: past, attemptId: 'a', submittedAt: null }, now)).toBe('overdue');
  });
  it('đã nộp: submitted / late (so với due_at)', () => {
    expect(computeStatus({ dueAt: future, attemptId: 'a', submittedAt: '2026-11-10T00:00:00.000Z' }, now)).toBe('submitted');
    expect(computeStatus({ dueAt: past, attemptId: 'a', submittedAt: '2026-11-10T00:00:00.000Z' }, now)).toBe('late');
    expect(computeStatus({ dueAt: null, attemptId: 'a', submittedAt: '2026-11-10T00:00:00.000Z' }, now)).toBe('submitted');
  });
});

describe('FakeD1 giống D1', () => {
  it('batch rollback khi lỗi, meta.changes, undefined -> null, giới hạn 100 tham số', async () => {
    const { d1 } = createEnv();
    const db = d1.asD1();
    await expect(
      db.batch([
        db.prepare("INSERT INTO settings (key, value) VALUES ('a', '1')"),
        db.prepare("INSERT INTO settings (key, value) VALUES ('a', '2')"), // trùng khoá
      ]),
    ).rejects.toThrow();
    expect(await db.prepare("SELECT 1 AS x FROM settings WHERE key = 'a'").first()).toBeNull();
    const r = await db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').bind('k', undefined as unknown as string).run().catch((e: Error) => e);
    expect(r).toBeInstanceOf(Error); // value NOT NULL → undefined đã thành null
    const up = await db.prepare("UPDATE settings SET value = '1' WHERE key = 'fee_per_session'").run();
    expect(up.meta.changes).toBe(1);
    expect(() => db.prepare('SELECT 1').bind(...Array(101).fill(1))).toThrow();
  });
});
