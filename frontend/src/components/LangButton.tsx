// Nút đổi ngôn ngữ. Chữ trên nút và nhãn viết bằng ngôn ngữ sẽ chuyển sang, để người chưa đọc được trang vẫn hiểu.
import { getLang } from '@toan12/shared';
import { switchLanguage } from '../lib/lang';

export function LangButton({ className }: { className: string }) {
  const next = getLang() === 'en' ? 'vi' : 'en';
  const label = next === 'en' ? 'Switch to English' : 'Chuyển sang tiếng Việt';
  return (
    <button type="button" lang={next} className={className} aria-label={label} title={label} onClick={switchLanguage}>
      <span className="text-sm font-bold">{next.toUpperCase()}</span>
    </button>
  );
}
