# Cài đặt và triển khai

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
cp backend/.dev.vars.example backend/.dev.vars   # đặt JWT_SECRET, SETUP_TOKEN
npm run db:migrate:local
npm run dev:api      # http://127.0.0.1:8787
npm run dev:web      # http://localhost:5173 (proxy /api sang 8787)
```

Mở `http://localhost:5173/setup`, nhập `SETUP_TOKEN` để tạo tài khoản gia sư. Gia sư tạo tài khoản học sinh, phụ huynh trong mục **Học sinh**.

**Xem thử với dữ liệu mẫu:** `npm run demo`, mở http://localhost:8788. Tài khoản `giasu`, `hoaian`, `quocbinh`, `minhchi`, `tiendung`, `phuhuynh`, mật khẩu `matkhau123`. Dữ liệu mẫu nằm ở database riêng (`backend/.wrangler/demo`), không đụng dữ liệu thật. Tạo lại từ đầu: `npm run demo -- --reset`.

Kiểm tra: `npm test`, `npm run typecheck`, `npm run build`.

## Đưa lên Cloudflare (miễn phí)

`backend/wrangler.jsonc` đang trỏ tới database của tác giả; tự triển khai thì tạo database riêng và thay `database_id`.

```bash
npx wrangler login
npx wrangler d1 create toan12          # dán database_id vào backend/wrangler.jsonc
cd backend
npx wrangler secret put JWT_SECRET     # chuỗi ngẫu nhiên dài
npx wrangler secret put SETUP_TOKEN
cd ..
npm run deploy                         # build frontend, áp migration, deploy Worker
```

Sao lưu: D1 tự giữ lịch sử 7 ngày (`wrangler d1 time-travel`); nên xuất câu hỏi ra file `.tex` trong **Cài đặt** mỗi tháng.

`wrangler d1 export` không chạy được với database này vì có bảng tìm kiếm FTS5 (`questions_fts`). Muốn sao lưu đầy đủ: đọc từng bảng bằng `wrangler d1 execute --remote --json`, bỏ các bảng `questions_fts*`, khi khôi phục thì chạy lại `INSERT INTO questions_fts(questions_fts) VALUES('rebuild')`.

## Bản dùng thử công khai

`npm run deploy:demo` đưa bản dùng thử lên Worker riêng tên `toan12-demo` (cấu hình ở `demo/wrangler.jsonc`). Worker này chỉ có tệp tĩnh: không gắn database, secret hay API.

- Backend và SQLite (WebAssembly) chạy ngay trong trình duyệt của khách, mã ở `frontend/src/demo/`. Dữ liệu lưu trong IndexedDB của từng người, nên khách không ảnh hưởng tới nhau hay tới web thật.
- Dữ liệu mẫu lấy từ `scripts/demo-data.mjs`, dùng chung với `npm run demo`, và tự tạo lại sau 3 ngày để ngày tháng luôn mới.
- Bản thật (`npm run build`) không chứa mã này.
- Sửa giao diện hay backend xong, chạy lại `npm run deploy:demo` để bản dùng thử có thay đổi. Đổi địa chỉ thì sửa `DEMO_URL` trong `frontend/vite.config.ts` và link trong README.

## Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn)

1. Tạo khoá miễn phí ở Google AI Studio (mục API keys).
2. `cd backend && npx wrangler secret put GEMINI_API_KEY`, rồi `npm run deploy`.
3. Đổi model hoặc số lượt tối đa mỗi ngày trong `backend/wrangler.jsonc` (`GEMINI_MODEL`, `AI_DAILY_LIMIT`; mặc định `gemini-3.8-flash`, 20 lượt).

Khoá chỉ nằm ở Worker, trình duyệt không thấy. AI có thể ra đáp án sai: câu sinh ra luôn hiện ở khung xem trước để gia sư duyệt.

## Đề soạn sẵn (`exams/`)

| File | Dùng để |
| --- | --- |
| `*.yaml` | Ngân hàng đề gốc |
| `ma-tran-*.xlsx` | Ma trận và bảng đặc tả |
| `*_out/*.pdf`, `*.docx` | Đề in và đáp án |
| `*.extest.tex` | Dán vào **Câu hỏi > Nhập từ LaTeX** |
| `*.web.json` | Nạp thẳng câu hỏi + đề qua API |

```bash
python scripts/yaml_to_web.py exams/phuong-trinh-mat-cau.yaml --topic "Phương trình mặt cầu" --duration 60
TUTOR_PASSWORD=... node scripts/seed-exam.mjs exams/phuong-trinh-mat-cau.web.json --url https://<ten-mien> --user <ten-dang-nhap>
```
