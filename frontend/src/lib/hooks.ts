import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function useMediaQuery(query: string): boolean {
  const [m, setM] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

/** Kích thước thật của khung: danh sách và biểu đồ tự tính theo số này để vừa khít màn hình. */
export function useSize<T extends HTMLElement>(width = 0, height = 0) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width, height });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

/** Màn hình đủ lớn để mọi thứ nằm trong một khung hình (cùng điều kiện với biến thể `fit:` trong index.css). */
export const useNoScroll = () => useMediaQuery('(min-width: 1024px) and (min-height: 540px)');

/** Một lựa chọn lưu trên địa chỉ trang, để quay lại vẫn đúng chỗ đang xem. */
export function useParamState(key: string, fallback = ''): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams();
  const set = (v: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (v === fallback) next.delete(key);
        else next.set(key, v);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  return [params.get(key) ?? fallback, set];
}

/** Xoá nhiều lựa chọn khỏi địa chỉ trong một lần (nút Bỏ lọc). */
export function useClearParams(...keys: string[]): () => void {
  const [, setParams] = useSearchParams();
  return () =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        keys.forEach((k) => next.delete(k));
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/** Cập nhật đồng hồ mỗi `ms` mili giây (dùng cho đếm ngược). */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

// ---------- Giao diện sáng / tối ----------
const THEME_KEY = 'toan12:theme';
export function applyStoredTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  } catch {
    /* localStorage bị chặn: bỏ qua */
  }
}
export function useTheme() {
  const sysDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [forced, setForced] = useState<'light' | 'dark' | null>(() => {
    const t = document.documentElement.dataset.theme;
    return t === 'light' || t === 'dark' ? t : null;
  });
  const dark = forced ? forced === 'dark' : sysDark;
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setForced(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* bỏ qua */
    }
  };
  return { dark, toggle };
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return { copied, copy };
}

/** Tải một chuỗi về máy dưới dạng file. */
export function downloadText(filename: string, text: string, mime = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
