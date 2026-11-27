# Toán 12 cùng gia sư

Website dạy học Toán 12 cho 1 gia sư, các phụ huynh và học sinh: ngân hàng câu hỏi LaTeX/TikZ,
đề trắc nghiệm 3 dạng (4 phương án, Đúng/Sai, trả lời ngắn 4 ô), chấm tự động, bài về nhà,
khích lệ (XP, huy hiệu, lời khen), nhật ký buổi học, thống kê có biểu đồ, kết toán học phí 200.000đ/buổi.

Chạy miễn phí trên Cloudflare Workers + D1. Thiết kế chi tiết: [docs/THIET-KE.md](docs/THIET-KE.md),
API: [docs/API.md](docs/API.md), giao diện: [docs/UI.md](docs/UI.md).

## Cấu trúc

```
shared/    Kiểu dữ liệu, chấm điểm, parser ex_test, khích lệ, tìm kiếm không dấu (có test)
backend/   Cloudflare Worker (Hono) + D1, phục vụ /api và file tĩnh
frontend/  React + Vite + Tailwind v4
docs/      Thiết kế, API, đặc tả UI
```

## Chạy trên máy

Yêu cầu Node.js 22+.

```bash
npm install
cp backend/.dev.vars.example backend/.dev.vars   # sửa JWT_SECRET, SETUP_TOKEN
npm run db:migrate:local
npm run dev:api      # http://127.0.0.1:8787
npm run dev:web      # http://localhost:5173 (proxy /api sang 8787)
```

Mở `http://localhost:5173/setup`, nhập `SETUP_TOKEN` để tạo tài khoản gia sư. Sau đó gia sư
tạo tài khoản cho học sinh và phụ huynh trong mục **Học sinh**.

## Kiểm tra

```bash
npm test          # test shared + backend
npm run typecheck
npm run build
```

## Đề soạn sẵn (`exams/`)

| File | Dùng để |
|---|---|
| `*.yaml` | Ngân hàng đề gốc (định dạng skill exam-latex-word) |
| `ma-tran-*.xlsx` | Ma trận + bảng đặc tả (công thức tự tính khi mở bằng Excel) |
| `*_out/de_101.pdf`, `.docx`, `dap_an.*` | Đề in và đáp án |
| `*.extest.tex` | Dán vào **Câu hỏi > Nhập từ LaTeX** trên web |
| `*.web.json` | Nạp thẳng câu hỏi + đề qua API |

Sinh lại và nạp vào web:

```bash
python scripts/yaml_to_web.py exams/phuong-trinh-mat-cau.yaml --topic "Phương trình mặt cầu" --tags "mặt cầu,Oxyz" --duration 60
TUTOR_PASSWORD=... node scripts/seed-exam.mjs exams/phuong-trinh-mat-cau.web.json --url https://<ten-mien> --user <ten-gia-su>
```

## Đưa lên mạng (miễn phí)

```bash
npx wrangler login
npx wrangler d1 create toan12          # dán database_id vào backend/wrangler.jsonc
cd backend
npx wrangler secret put JWT_SECRET     # chuỗi ngẫu nhiên dài
npx wrangler secret put SETUP_TOKEN
cd ..
npm run deploy                         # build frontend, áp migration, deploy Worker
```

Sao lưu: D1 tự giữ lịch sử 7 ngày (`wrangler d1 time-travel`); nên xuất câu hỏi ra file `.tex`
trong **Cài đặt** mỗi tháng.
