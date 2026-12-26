import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dev server của Vite chèn script inline (React Refresh) nên bỏ thẻ CSP khi chạy dev.
// Bản build giữ nguyên CSP trong index.html.
function devNoCsp(): Plugin {
  return {
    name: 'dev-no-csp',
    apply: 'serve',
    transformIndexHtml: (html) => html.replace(/<meta[^>]*id="csp"[^>]*>/, ''),
  };
}

const DEMO_URL = 'https://toan12-demo.toan12-backend.workers.dev';
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Bản dùng thử công khai: thẻ giới thiệu và ảnh xem trước khi chia sẻ link */
function demoPage(): Plugin {
  const title = 'Dùng thử Toán 12 cùng gia sư';
  const about = 'Ra đề, chấm tự động, tìm chủ đề yếu, tính học phí và báo cáo phụ huynh ở một nơi. Miễn phí, mã nguồn mở. Dùng thử ngay, không cần tài khoản.';
  return {
    name: 'demo-page',
    transformIndexHtml: (html) =>
      html
        .replace(/<title>.*<\/title>/, `<title>${title}</title>`)
        .replace(
          /<meta name="description"[^>]*>/,
          `<meta name="description" content="${about}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${DEMO_URL}/" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${about}" />
    <meta property="og:image" content="${DEMO_URL}/xem-truoc.jpg" />
    <meta name="twitter:card" content="summary_large_image" />`,
        ),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'xem-truoc.jpg', source: readFileSync(file('../docs/images/xem-truoc.jpg')) });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), devNoCsp(), ...(mode === 'demo' ? [demoPage()] : [])],
  resolve: { alias: { '@demo/api': file('../backend/src/app.ts'), '@demo/data': file('../scripts/demo-data.mjs') } },
  server: {
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  build: {
    outDir: mode === 'demo' ? 'dist-demo' : 'dist',
    // Đổi thư mục để bỏ các tệp mà trình duyệt lỡ lưu nhầm trang HTML trong lần cập nhật ngày 25/12/2026
    assetsDir: 'assets/v2',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('katex')) return 'katex';
          if (id.includes('/motion') || id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion';
          if (/node_modules\/(react|react-dom|react-router|scheduler|@tanstack)\//.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
}));
