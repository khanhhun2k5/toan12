// Điểm vào Worker. File này CHỈ được export default: workerd từ chối mọi export có tên không phải handler
// (vì vậy `app` nằm ở ./app để test import trực tiếp).
import type { Bindings } from './env';
import { app } from './app';

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext): Response | Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return app.fetch(request, env, ctx);
    // Tới đây là đường dẫn không có tệp tĩnh. Tệp trong /assets thiếu phải trả 404 không lưu cache: nếu trả trang HTML
    // kèm header lưu một năm của /assets/*, trình duyệt sẽ giữ bản hỏng (font, script) rất lâu.
    if (pathname.startsWith('/assets/')) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    return env.ASSETS.fetch(new Request(new URL('/', request.url), request)); // trang của SPA
  },
} satisfies ExportedHandler<Bindings>;
