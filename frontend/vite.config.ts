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

export default defineConfig({
  plugins: [react(), tailwindcss(), devNoCsp()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  build: {
    outDir: 'dist',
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
});
