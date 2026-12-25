// Chặn rời trang khi còn thay đổi chưa lưu: hỏi lại bằng hộp thoại, đóng tab thì dùng cảnh báo của trình duyệt.
import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '../components/Dialog';

export function useUnsavedGuard(dirty: boolean) {
  const skip = useRef(false);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !skip.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!skip.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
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
        title="Rời trang khi chưa lưu?"
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        message="Các thay đổi trên trang này chưa được lưu và sẽ mất."
      />
    ),
  };
}
