<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="Logo Toán 12 cùng gia sư">
</p>

<h1 align="center">Toán 12 cùng gia sư</h1>

<p align="center"><b>Tiếng Việt</b> | <a href="README.en.md">English</a></p>

<p align="center">
  Website dạy kèm Toán 12 dành cho một gia sư, các học sinh và phụ huynh.<br>
  Ra đề, chấm tự động, theo dõi kết quả và học phí ở cùng một nơi.
</p>

<p align="center">
  <a href="#bắt-đầu-nhanh"><b>Bắt đầu nhanh</b></a> |
  <a href="#tính-năng">Tính năng</a> |
  <a href="#kiến-trúc">Kiến trúc</a> |
  <a href="#đưa-lên-mạng">Đưa lên mạng</a> |
  <a href="#tài-liệu">Tài liệu</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-1f5fd6?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.9-1f5fd6?logo=typescript&logoColor=white" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-1f5fd6?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Hono-4-14264f?logo=hono&logoColor=white" alt="Hono 4">
  <img src="https://img.shields.io/badge/Cloudflare-Workers_+_D1-14264f?logo=cloudflare&logoColor=white" alt="Cloudflare Workers và D1">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-14743f" alt="Giấy phép MIT"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/ket-qua-toi.webp">
  <img src="docs/images/ket-qua.webp" alt="Trang kết quả học tập: điểm từng bài, điểm mất theo chủ đề, dạng câu và mức độ, nhịp học">
</picture>

## Tính năng

| Gia sư | Học sinh | Phụ huynh |
|---|---|---|
| Ngân hàng câu hỏi LaTeX, hình TikZ, nhập từ `ex_test` | Làm bài cuộn cả đề hoặc xem từng câu, tự lưu nháp, tạm dừng khi được phép | Kết quả học tập của con |
| Ra đề nhanh: sinh câu mới hoặc lấy từ ngân hàng, đổi từng câu, giao bài | Xem điểm, đáp án và lời giải ngay sau khi nộp | Bài đã giao, bài quá hạn |
| Trình chiếu khi dạy; in đề ra A4 hoặc PDF, chọn 6 font chữ và 5 font công thức | Biết chủ đề nào mất nhiều điểm nhất | Lịch và nhận xét từng buổi học |
| Lịch dạy cố định; ghi và sửa buổi học ngay cạnh lịch, kèm phiếu | XP, 149 thành tựu và lời khen của gia sư | Học phí từng tháng |
| Học phí 12 tháng; báo cáo tháng gửi phụ huynh (ảnh hoặc PDF) có mã QR nhận tiền, chọn được font | | In đề của con |
| Tìm nhanh học sinh, đề, bài đã giao, buổi học, câu hỏi trên thanh tiêu đề (Ctrl K) | | |

**Ba dạng câu trắc nghiệm, chấm tự động:** bốn phương án, Đúng/Sai, trả lời ngắn 4 ô.

**Giám sát khi làm bài:** gia sư thấy các lần học sinh chuyển tab, mở ứng dụng khác hoặc sao chép đề.

**Sinh đề tự động, miễn phí, không cần AI:** 28 chủ đề của lớp 10, 11, 12 và chuyên đề, 104 dạng bài, 179 mẫu câu. Số liệu ngẫu nhiên, đáp án và lời giải tính bằng công thức. Có nút tạo ngay đề thi thử 22 câu.

**Sinh câu hỏi bằng AI (tuỳ chọn):** dùng Google Gemini; gia sư luôn duyệt trước khi lưu.

**Prompt mẫu cho AI bên ngoài:** tạo câu prompt để gửi ChatGPT, Gemini hoặc Claude, sinh cả đề hoặc một câu, rồi dán kết quả vào trang Nhập từ LaTeX. Xem [Prompt sinh đề](docs/PROMPT-SINH-DE.md).

**Hai ngôn ngữ:** giao diện tiếng Việt và tiếng Anh, đổi bằng nút EN/VI ở góc trên. Nội dung câu hỏi vẫn là tiếng Việt.

**Vừa một màn hình:** trên máy tính hầu hết các trang không phải cuộn, trừ lúc làm đề, xem đề và báo cáo gửi phụ huynh; trên điện thoại có bố cục riêng, có giao diện sáng và tối.

## Hình ảnh

Mọi tên và số liệu trong ảnh là dữ liệu mẫu.

| Trang chủ gia sư | Ra đề nhanh |
|---|---|
| ![Trang chủ gia sư](docs/images/gia-su.webp) | ![Ra đề nhanh](docs/images/ra-de-nhanh.webp) |
| **Lịch buổi học** | **Học sinh làm bài** |
| ![Lịch buổi học](docs/images/buoi-hoc.webp) | ![Học sinh làm bài](docs/images/lam-bai.webp) |
| **Prompt mẫu cho AI** | |
| ![Prompt mẫu cho AI](docs/images/prompt.webp) | |

<details>
<summary><b>Trang đăng nhập và bản điện thoại</b></summary>
<br>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dang-nhap-toi.webp">
  <img src="docs/images/dang-nhap.webp" alt="Trang đăng nhập">
</picture>
<p align="center">
  <img src="docs/images/dien-thoai-dang-nhap.webp" width="32%" alt="Đăng nhập trên điện thoại">
  <img src="docs/images/dien-thoai-hoc-sinh.webp" width="32%" alt="Trang chủ học sinh trên điện thoại">
  <img src="docs/images/dien-thoai-phu-huynh.webp" width="32%" alt="Trang phụ huynh trên điện thoại">
</p>
</details>

## Bắt đầu nhanh

Cần [Node.js](https://nodejs.org) 22.12 trở lên.

```bash
git clone https://github.com/khanhhun2k5/toan12.git
cd toan12
npm install
npm run demo
```

Mở http://localhost:8788. Lần đầu mất vài phút để tạo dữ liệu mẫu. Mật khẩu chung là `matkhau123`:

| Vai trò | Tên đăng nhập |
|---|---|
| Gia sư | `giasu` |
| Học sinh | `hoaian`, `quocbinh`, `minhchi`, `tiendung` |
| Phụ huynh | `phuhuynh` |

Các tài khoản này chỉ có trên máy bạn, không có trên website thật.

<details>
<summary><b>Chạy để lập trình</b></summary>

```bash
cp backend/.dev.vars.example backend/.dev.vars   # đặt JWT_SECRET và SETUP_TOKEN
npm run db:migrate:local
npm run build       # tạo frontend/dist mà Worker cần
npm run dev:api     # cửa sổ 1: http://127.0.0.1:8787
npm run dev:web     # cửa sổ 2: http://localhost:5173
```

Mở http://localhost:5173/setup và nhập `SETUP_TOKEN` để tạo tài khoản gia sư.

</details>

| Lệnh | Việc |
|---|---|
| `npm test` | Chạy toàn bộ kiểm thử của `shared` và `backend` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript ở cả ba gói |
| `npm run build` | Đóng gói website vào `frontend/dist` |
| `npm run demo -- --reset` | Tạo lại dữ liệu mẫu từ đầu |
| `npm run deploy` | Đóng gói, cập nhật database và đưa lên Cloudflare |

## Kiến trúc

Một Cloudflare Worker phục vụ cả website lẫn API, dữ liệu nằm trong một database D1. Quy mô một gia sư chạy được trong gói miễn phí của Cloudflare.

```mermaid
flowchart LR
  A["Trình duyệt<br/>React, KaTeX"] -->|"/"| B["File tĩnh<br/>frontend/dist"]
  A -->|"/api"| C["Worker<br/>Hono"]
  C --> D[("D1<br/>SQLite")]
  C -.->|tuỳ chọn| E["Google Gemini"]
  S["shared<br/>chấm điểm, phân tích, LaTeX"] --- A
  S --- C
```

```
toan12/
├─ frontend/     React, Vite, Tailwind CSS
├─ backend/      Worker (Hono), migration của D1
├─ shared/       Luật chấm điểm, phân tích kết quả, đọc LaTeX, bản dịch; dùng ở cả hai phía
├─ exams/        Đề soạn sẵn
├─ scripts/      Bản dùng thử, nạp đề, chuẩn bị font in
├─ docs/         Tài liệu
└─ graphify-out/ Đồ thị tri thức của mã nguồn
```

**Bảo mật:** mật khẩu băm PBKDF2-SHA256 100.000 vòng, phiên đăng nhập trong cookie HttpOnly, chống CSRF, khoá 15 phút khi nhập sai 5 lần. Đáp án không gửi xuống trình duyệt khi học sinh đang làm bài.

## Đưa lên mạng

`backend/wrangler.jsonc` đang trỏ tới database của tác giả. Hãy tạo database riêng và thay `database_id` trước khi chạy:

```bash
npx wrangler login
npx wrangler d1 create toan12       # chép database_id vào backend/wrangler.jsonc
cd backend
npx wrangler secret put JWT_SECRET  # chuỗi ngẫu nhiên từ 32 ký tự
npx wrangler secret put SETUP_TOKEN
cd ..
npm run deploy
```

Sao lưu, bật AI và nạp đề soạn sẵn: xem [Cài đặt và triển khai](docs/CAI-DAT.md).

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [Cài đặt và triển khai](docs/CAI-DAT.md) | Chạy trên máy, đưa lên mạng, sao lưu, bật AI |
| [Prompt sinh đề](docs/PROMPT-SINH-DE.md) | Prompt mẫu để AI sinh cả đề hoặc một câu |
| [API](docs/API.md) | Các endpoint, quyền truy cập, mã lỗi |
| [Giao diện](docs/UI.md) | Màu, chữ, bố cục, component |
| [Kiến trúc](docs/KIEN-TRUC.md) | Hạn mức của gói miễn phí và hướng tối ưu |
| [Cấu trúc dự án](docs/CAU-TRUC.md) | Cách sắp xếp thư mục và hướng cải tổ |
| [Thiết kế](docs/THIET-KE.md) và [Thiết kế v2](docs/THIET-KE-V2.md) | Yêu cầu và quyết định thiết kế |
| [Đồ thị mã nguồn](graphify-out/GRAPH_REPORT.md) | Báo cáo Graphify; tải `graphify-out/graph.html` về để xem tương tác |

## Mã nguồn mở đã dùng

[React](https://github.com/react/react), [Vite](https://github.com/vitejs/vite), [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [Hono](https://github.com/honojs/hono), [TanStack Query](https://github.com/TanStack/query), [KaTeX](https://github.com/KaTeX/KaTeX), [Temml](https://github.com/ronkok/Temml), [MathLive](https://github.com/arnog/mathlive), [Tabler Icons](https://github.com/tabler/tabler-icons), [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), [STIX Two](https://github.com/stipub/stixfonts). Trang đăng nhập tham khảo cách trình bày của Stripe và [Dub](https://github.com/dubinc/dub).

## Giấy phép

Phát hành theo [giấy phép MIT](LICENSE): được tự do dùng, sửa và chia sẻ, kể cả cho mục đích thương mại, miễn là giữ lại thông báo bản quyền. Các font cho bản in có [giấy phép riêng](frontend/src/assets/print-fonts/README.md).
