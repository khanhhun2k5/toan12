// Mở bản dùng thử: dựng dữ liệu trong trình duyệt trước khi nạp giao diện.
import { t } from '@toan12/shared';

function say(text: string): void {
  const p = document.createElement('p');
  p.className = 'flex min-h-dvh items-center justify-center px-6 text-center text-muted';
  p.setAttribute('role', 'status');
  p.textContent = text;
  document.getElementById('root')!.replaceChildren(p);
}

export async function startDemo(): Promise<void> {
  try {
    const { startServer } = await import('./server');
    await startServer((percent) => say(t('Đang chuẩn bị dữ liệu mẫu: {0}%', percent)));
    document.getElementById('root')!.replaceChildren();
  } catch (e) {
    say(t('Trình duyệt này không chạy được bản dùng thử. Bạn thử trình duyệt khác hoặc cập nhật bản mới nhé.'));
    throw e;
  }
}
