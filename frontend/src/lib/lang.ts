// Ngôn ngữ giao diện: ghi nhớ trên trình duyệt. Đổi ngôn ngữ thì tải lại trang, vì nhiều nhãn được tạo lúc nạp mã.
import { getLang, setLanguage, type Lang } from '@toan12/shared/i18n';

const LANG_KEY = 'toan12:lang';

function storedLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi'; // localStorage bị chặn
  }
}

/** Gọi trước khi nạp ứng dụng. Từ điển tiếng Anh chỉ tải khi cần. */
export async function initLanguage(): Promise<void> {
  if (storedLang() !== 'en') return;
  try {
    const { EN } = await import('@toan12/shared/locales/en');
    setLanguage('en', EN);
    document.documentElement.lang = 'en';
    document.title = EN.ui['Toán 12 cùng gia sư'] ?? document.title;
  } catch {
    /* không tải được từ điển: dùng tiếng Việt */
  }
}

export function switchLanguage(): void {
  try {
    localStorage.setItem(LANG_KEY, getLang() === 'en' ? 'vi' : 'en');
  } catch {
    return;
  }
  window.location.reload();
}
