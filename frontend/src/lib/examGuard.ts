// Giám sát khi làm bài: phát hiện rời tab / chuyển cửa sổ / thoát toàn màn hình / sao chép đề,
// ghi vào hàng đợi localStorage rồi gửi lên máy chủ (gửi lại an toàn vì máy chủ upsert theo id).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { IntegrityEventInput, IntegrityKind } from '@toan12/shared';
import { api, ApiError } from './api';

const KEY = (id: string) => `toan12:integrity:${id}`;
/** Chuyển cửa sổ ngắn hơn ngưỡng này (thông báo hệ thống bật lên, bấm nhầm) thì bỏ qua. */
const BLUR_MIN_MS = 2000;
const COPY_THROTTLE_MS = 5000;
/** Khớp MAX_PER_REQUEST ở máy chủ. */
const BATCH = 50;

interface Stored {
  ev: IntegrityEventInput;
  sent: boolean;
}

function load(attemptId: string): Record<string, Stored> {
  try {
    const raw = localStorage.getItem(KEY(attemptId));
    return raw ? (JSON.parse(raw) as Record<string, Stored>) : {};
  } catch {
    return {};
  }
}

function persist(attemptId: string, q: Record<string, Stored>) {
  try {
    localStorage.setItem(KEY(attemptId), JSON.stringify(q));
  } catch {
    /* localStorage bị chặn: vẫn giữ trong bộ nhớ */
  }
}

export function clearGuard(attemptId: string) {
  try {
    localStorage.removeItem(KEY(attemptId));
  } catch {
    /* bỏ qua */
  }
}

function newEventId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}

const isLeave = (k: IntegrityKind) => k === 'hidden' || k === 'blur';
const isEditable = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;

export interface GuardWarning {
  kind: IntegrityKind;
  awayMs: number | null;
}

export function useExamGuard(attemptId: string) {
  const queue = useRef<Record<string, Stored>>(null as unknown as Record<string, Stored>);
  // Đọc localStorage một lần (DoExam render lại mỗi giây).
  if (queue.current === null) queue.current = load(attemptId);
  const count = () => Object.values(queue.current).filter((s) => isLeave(s.ev.kind)).length;
  const [leaveCount, setLeaveCount] = useState(count);
  const [warning, setWarning] = useState<GuardWarning | null>(null);
  const [fullscreen, setFullscreen] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  const stopped = useRef(false);
  const sending = useRef<Promise<void> | null>(null);
  /** Sự kiện rời trang đang diễn ra (chưa quay lại). */
  const away = useRef<{ id: string; since: number } | null>(null);

  const put = useCallback(
    (ev: IntegrityEventInput) => {
      queue.current = { ...queue.current, [ev.id]: { ev, sent: false } };
      persist(attemptId, queue.current);
      setLeaveCount(count());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [attemptId],
  );

  const hasPending = () => Object.values(queue.current).some((s) => !s.sent);

  const flush = useCallback(
    (keepalive = false): Promise<void> => {
      if (stopped.current) return Promise.resolve();
      if (sending.current && !keepalive) return sending.current;
      const pending = Object.values(queue.current).filter((s) => !s.sent).map((s) => s.ev).slice(0, BATCH);
      let ok = false;
      if (!pending.length) return Promise.resolve();
      const p = api.attempts
        .events(attemptId, pending, keepalive)
        .then(() => {
          // Đánh dấu đã gửi kể cả sự kiện máy chủ bỏ qua (dữ liệu hỏng), tránh gửi lại mãi.
          // Chỉ đánh dấu đúng bản đã gửi: nếu trong lúc gửi sự kiện được cập nhật (awayMs) thì vẫn gửi lại.
          const next = { ...queue.current };
          for (const ev of pending) if (next[ev.id]?.ev === ev) next[ev.id] = { ev, sent: true };
          queue.current = next;
          persist(attemptId, next);
          ok = true;
        })
        .catch((e: unknown) => {
          // Bài đã nộp / đã huỷ: thôi gửi. Lỗi mạng: giữ lại, lần sau gửi tiếp.
          if (e instanceof ApiError && (e.status === 409 || e.status === 404 || e.status === 403)) stopped.current = true;
        })
        .finally(() => {
          if (sending.current === p) sending.current = null;
        })
        // Còn sự kiện mới hoặc vừa cập nhật trong lúc gửi (vd: awayMs khi quay lại): gửi tiếp ngay.
        .then(() => (ok && !stopped.current && hasPending() ? flushRef.current() : undefined));
      sending.current = p;
      return p;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [attemptId],
  );
  const flushRef = useRef(flush);
  flushRef.current = flush;

  const record = useCallback(
    (kind: IntegrityKind, at = Date.now()): string => {
      const id = newEventId();
      put({ id, kind, at: new Date(at).toISOString(), awayMs: null });
      return id;
    },
    [put],
  );

  useEffect(() => {
    let blurTimer: ReturnType<typeof setTimeout> | undefined;
    let lastCopy = 0;

    const leave = (kind: 'hidden' | 'blur', since: number) => {
      if (away.current || stopped.current) return;
      away.current = { id: record(kind, since), since };
      void flush(true);
    };

    const comeBack = () => {
      clearTimeout(blurTimer);
      const a = away.current;
      if (!a) return;
      away.current = null;
      const stored = queue.current[a.id];
      if (!stored) return;
      const awayMs = Date.now() - a.since;
      put({ ...stored.ev, awayMs });
      setWarning({ kind: stored.ev.kind, awayMs });
      void flush();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(blurTimer);
        leave('hidden', Date.now());
      } else comeBack();
    };

    const onBlur = () => {
      const since = Date.now();
      // Focus chuyển vào iframe (vd: nội dung nhúng) cũng làm cửa sổ mất focus: không tính là rời trang.
      setTimeout(() => {
        if (document.activeElement instanceof HTMLIFrameElement) return;
        clearTimeout(blurTimer);
        blurTimer = setTimeout(() => {
          if (document.visibilityState === 'visible' && !document.hasFocus()) leave('blur', since);
        }, BLUR_MIN_MS);
      }, 0);
    };

    const onFocus = () => comeBack();

    const onCopy = (e: ClipboardEvent) => {
      if (isEditable(e.target)) return; // cho phép sao chép trong ô trả lời của chính em
      e.preventDefault();
      const now = Date.now();
      if (now - lastCopy < COPY_THROTTLE_MS) return;
      lastCopy = now;
      record('copy', now);
      setWarning({ kind: 'copy', awayMs: null });
      void flush();
    };

    const onContextMenu = (e: MouseEvent) => {
      if (!isEditable(e.target)) e.preventDefault();
    };

    const onFullscreen = () => {
      const on = !!document.fullscreenElement;
      setFullscreen(on);
      if (!on && !stopped.current) {
        record('fullscreen_exit');
        setWarning({ kind: 'fullscreen_exit', awayMs: null });
        void flush();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCopy);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('fullscreenchange', onFullscreen);
    // Gửi nốt sự kiện còn tồn từ lần mở trước (vd: đóng tab khi đang rời trang).
    void flush();
    return () => {
      clearTimeout(blurTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCopy);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [flush, put, record]);

  const enterFullscreen = useCallback(() => {
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }, []);

  /** Gọi trước khi nộp: gửi hết sự kiện còn tồn (tối đa 3 giây), rồi ngừng giám sát. */
  const finish = useCallback(async () => {
    const deadline = Date.now() + 3000;
    // Chờ request đang chạy rồi gửi tiếp tới khi hết hàng đợi (hoặc hết 3 giây / lỗi mạng).
    while (!stopped.current && Date.now() < deadline) {
      if (sending.current) await Promise.race([sending.current, new Promise((r) => setTimeout(r, deadline - Date.now()))]);
      else if (hasPending()) {
        const before = Object.values(queue.current).filter((s) => !s.sent).length;
        await Promise.race([flush(), new Promise((r) => setTimeout(r, deadline - Date.now()))]);
        if (Object.values(queue.current).filter((s) => !s.sent).length >= before) break; // không tiến triển: lỗi mạng
      } else break;
    }
    stopped.current = true;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, [flush]);

  /** Nộp lỗi thì giám sát tiếp. */
  const resume = useCallback(() => {
    stopped.current = false;
  }, []);

  return {
    leaveCount,
    warning,
    dismissWarning: () => setWarning(null),
    fullscreen,
    canFullscreen: typeof document !== 'undefined' && !!document.fullscreenEnabled,
    enterFullscreen,
    finish,
    resume,
  };
}
