# Backend — Worker (Hono) + D1

API nằm dưới `/api`, hợp đồng ở `../docs/API.md`. Cùng một Worker phục vụ cả SPA (`../frontend/dist`) qua Static Assets.

## Chạy local

```bash
cd backend
cp .dev.vars.example .dev.vars        # sửa JWT_SECRET (chuỗi ngẫu nhiên dài) và SETUP_TOKEN
npm run db:migrate:local              # áp migrations/ vào D1 local
npm run dev                           # http://localhost:8787
```

Cần có thư mục `../frontend/dist` (chạy `npm run build -w frontend` một lần, hoặc tạo tạm `index.html`).
Lần đầu mở web: tạo tài khoản gia sư bằng `POST /api/auth/setup` với `SETUP_TOKEN`.

## Test

```bash
npm test -w backend          # vitest: D1 giả lập trên node:sqlite (FTS5 + JSON1), chạy cả luồng nghiệp vụ
npm run typecheck -w backend
```

## Tạo DB thật và triển khai

```bash
npx wrangler login
npx wrangler d1 create toan12         # chép database_id in ra vào wrangler.jsonc (thay THAY_BANG_ID_THAT)
npx wrangler secret put JWT_SECRET    # chuỗi ngẫu nhiên >= 32 ký tự
npx wrangler secret put SETUP_TOKEN   # mã dùng một lần để tạo gia sư; để trống = tắt endpoint setup
npm run build -w frontend
npm run deploy                        # ở thư mục gốc: build + áp migrations --remote + wrangler deploy
```

## Ghi chú kiến trúc

- `src/index.ts` chỉ `export default` (workerd từ chối export có tên khác); app Hono ở `src/app.ts`.
- Giới hạn Workers free: ≤ 50 truy vấn D1/request, ≤ 100 tham số/câu lệnh, CPU 10 ms — ghi nhiều dòng dùng `db.batch` + INSERT nhiều dòng (`lib/db.ts#multiInsert`); thống kê dùng vài truy vấn tổng hợp.
- Chấm điểm chỉ trên `attempts.snapshot`; response `start`/`answers` không chứa `answer`/`solution`.
- Khoá đăng nhập theo username (5 lần sai → 15 phút).
