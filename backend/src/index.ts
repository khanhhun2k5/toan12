// Điểm vào Worker. File này CHỈ được export default: workerd từ chối mọi export có tên không phải handler
// (vì vậy `app` nằm ở ./app để test import trực tiếp).
import type { Bindings } from './env';
import { app } from './app';

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext): Response | Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return app.fetch(request, env, ctx);
    // Phòng khi run_worker_first khớp rộng hơn /api/*: file tĩnh / SPA do ASSETS phục vụ.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Bindings>;
