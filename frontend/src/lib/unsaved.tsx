// Chặn rời trang khi còn thay đổi chưa lưu: hỏi lại bằng hộp thoại, đóng tab thì dùng cảnh báo của trình duyệt.
import { t } from '@toan12/shared';
import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '../components/Dialog';

/** Các trang đang có thay đổi chưa lưu. Đăng xuất gỡ cả cây trang nên không qua useBlocker, phải tự hỏi. */
const open = new Set<object>();
export const hasUnsaved = () => open.size > 0;

export function useUnsavedGuard(dirty: boolean) {
  const skip = useRef(false);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !skip.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!skip.current) e.preventDefault();
    };
    const mark = {};
    open.add(mark);
    window.addEventListener('beforeunload', warn);
    return () => {
      open.delete(mark);
      window.removeEventListener('beforeunload', warn);
    };
  }, [dirty]);
  return {
    /** Gọi ngay trước khi tự chuyển trang sau khi lưu xong */
    release: () => {
      skip.current = true;
    },
    dialog: (
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        danger
        title={t('Rời trang khi chưa lưu?')}
        confirmLabel={t('Rời trang')}
        cancelLabel={t('Ở lại')}
        message={t('Các thay đổi trên trang này chưa được lưu và sẽ mất.')}
      />
    ),
  };
}
