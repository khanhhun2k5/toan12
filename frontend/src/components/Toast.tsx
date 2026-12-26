import { t } from '@toan12/shared';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle, WarningCircle, X } from './icons';
import { IconButton, cx } from './ui';

interface ToastItem {
  id: number;
  text: string;
  tone: 'good' | 'bad';
  undo?: () => void;
}
interface ToastApi {
  /** undo: hiện nút Hoàn tác trong thông báo */
  success: (text: string, undo?: () => void) => void;
  error: (text: string) => void;
}
const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const close = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((text: string, tone: 'good' | 'bad', undo?: () => void) => {
    const id = ++seq.current;
    setItems((l) => [...l.slice(-2), { id, text, tone, undo }]);
    // Lỗi cần thời gian đọc và xử lý: để lâu hơn, và luôn có nút đóng
    setTimeout(() => close(id), tone === 'bad' ? 12_000 : undo ? 8000 : 4000);
  }, [close]);
  const api = useMemo<ToastApi>(() => ({ success: (t, undo) => push(t, 'good', undo), error: (t) => push(t, 'bad') }), [push]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-36 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === 'bad' ? 'alert' : undefined}
            className={cx(
              'pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border bg-surface px-4 py-3 text-base shadow-lg',
              item.tone === 'good' ? 'border-good/50' : 'border-bad/50',
            )}
          >
            {item.tone === 'good' ? <CheckCircle size={22} weight="fill" className="shrink-0 text-good" aria-hidden /> : <WarningCircle size={22} weight="fill" className="shrink-0 text-bad" aria-hidden />}
            <span className="min-w-0">{item.text}</span>
            {item.undo && (
              <button
                type="button"
                className="-my-2 min-h-10 shrink-0 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft pointer-coarse:min-h-11"
                onClick={() => {
                  item.undo!();
                  close(item.id);
                }}
              >
                {t('Hoàn tác')}
              </button>
            )}
            <IconButton label={t('Đóng thông báo')} className="-my-2 -mr-2.5" onClick={() => close(item.id)}>
              <X size={18} aria-hidden />
            </IconButton>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast phải nằm trong ToastProvider');
  return v;
}
