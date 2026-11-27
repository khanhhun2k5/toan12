import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { cx } from './ui';

interface ToastItem {
  id: number;
  text: string;
  tone: 'good' | 'bad';
}
interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
}
const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const push = useCallback((text: string, tone: 'good' | 'bad') => {
    const id = ++seq.current;
    setItems((l) => [...l.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4000);
  }, []);
  const api = useMemo<ToastApi>(() => ({ success: (t) => push(t, 'good'), error: (t) => push(t, 'bad') }), [push]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              'pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border bg-surface px-4 py-3 text-base shadow-lg',
              t.tone === 'good' ? 'border-good/50' : 'border-bad/50',
            )}
          >
            {t.tone === 'good' ? <CheckCircle size={22} weight="fill" className="shrink-0 text-good" aria-hidden /> : <WarningCircle size={22} weight="fill" className="shrink-0 text-bad" aria-hidden />}
            <span>{t.text}</span>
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
