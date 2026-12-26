// Điểm vào: chọn ngôn ngữ xong mới nạp ứng dụng, để mọi nhãn đều đúng ngôn ngữ.
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './index.css';
import { initLanguage } from './lib/lang';

void initLanguage()
  .then(() => (import.meta.env.MODE === 'demo' ? import('./demo/start').then((m) => m.startDemo()) : undefined))
  .then(() => import('./app'));
