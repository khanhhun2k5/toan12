# Thiết kế hệ thống — Website học Toán 12 cùng gia sư

## 1. Phạm vi

**Người dùng:** 1 gia sư (quản trị), n phụ huynh, m học sinh (quy mô gia đình: m, n ≤ ~30).

**Chức năng chính**
1. Ngân hàng câu hỏi 3 dạng theo cấu trúc đề THPT 2025: trắc nghiệm 4 phương án, Đúng/Sai (4 ý), trả lời ngắn (4 ô).
   Soạn bằng LaTeX, xem trước trực tiếp, **nhập nhanh hàng loạt từ định dạng `ex_test`**, hình TikZ render sẵn thành SVG.
2. Tạo đề từ ngân hàng (lọc/tìm kiếm không dấu), giao bài về nhà / bài trên lớp, theo dõi trạng thái (chưa làm, đang làm, đã nộp, nộp trễ, quá hạn).
3. Học sinh làm bài trên web, tự lưu nháp, chấm tự động, xem lời giải; khích lệ bằng XP, cấp độ, chuỗi đúng hạn, huy hiệu, lời khen của gia sư.
4. Nhật ký buổi học (dạy tại nhà học sinh): nội dung đã dạy, nhận xét gửi phụ huynh, đánh giá tinh thần; kết toán lương theo tháng (200 000đ/buổi, chỉnh được).
5. Thống kê có biểu đồ cho gia sư / phụ huynh / học sinh: điểm theo thời gian, theo dạng câu, theo chủ đề, tỉ lệ BTVN, theo tháng.

**Không làm (MVP):** thanh toán online, chat, video call, nhiều gia sư, app mobile riêng (web responsive dùng tốt trên điện thoại/tablet), ứng dụng chạy khi mất mạng.

## 2. Phi chức năng

| Tiêu chí | Mục tiêu / giả định |
|---|---|
| Người dùng hoạt động | ≤ 50/ngày; đỉnh ~10 người làm bài cùng lúc |
| Phản hồi API | p95 < 200 ms (Workers chạy ở edge gần VN, D1 truy vấn có index) |
| Tải trang đầu | < 2,5 s trên 4G; JS tách theo vai trò, KaTeX/TikZJax tải lười |
| Chi phí | **0đ** — gói miễn phí Cloudflare (Workers 100k request/ngày, D1 5 GB, 5 triệu dòng đọc + 100k dòng ghi/ngày) |
| Lâu dài | D1 không bị "ngủ"/xoá khi ít dùng (khác Supabase free bị pause sau 7 ngày) |
| Sao lưu | D1 Time Travel 7 ngày (miễn phí) + nút xuất JSON/ex_test định kỳ |

**Ước lượng:** 30 HS × 3 bài/tuần × 22 câu ≈ 2 000 lượt trả lời/tuần. Mỗi lượt tự lưu nháp ghi 1 dòng → < 1 000 dòng ghi/ngày, xa giới hạn 100k.
Dữ liệu 5 năm: ~10 000 câu hỏi × 5 KB + 5 000 bài làm × 20 KB ≈ 150 MB < 500 MB/DB.

## 3. Kiến trúc

```mermaid
flowchart LR
  subgraph Browser["Trình duyệt (gia sư / PH / HS)"]
    SPA["React SPA\nTanStack Query cache\nKaTeX + SVG TikZ"]
    TJ["TikZJax (WASM)\nchỉ tải khi gia sư soạn hình"]
  end
  subgraph CF["Cloudflare (miễn phí)"]
    W["Worker (Hono)\n/api/* + phục vụ file tĩnh"]
    A["Static Assets\nfrontend/dist"]
    D1[("D1 SQLite\n+ FTS5 tìm kiếm")]
  end
  SPA -- "HTTPS JSON, cookie JWT" --> W
  W --> D1
  W -. "file tĩnh" .-> A
  TJ -- "SVG lưu kèm câu hỏi" --> SPA
```

- **Một Worker duy nhất** phục vụ cả SPA (Workers Static Assets) và API → cùng origin, cookie đơn giản, 1 lệnh deploy.
- **monorepo npm workspaces**: `shared/` (kiểu, chấm điểm, parser LaTeX, khích lệ — có test), `backend/` (Hono + D1), `frontend/` (React + Vite).
- Chấm điểm luôn chạy ở **server** trên snapshot đề; client chỉ dùng cùng code `shared` để hiển thị.

## 4. Quyết định quan trọng (ADR)

### ADR-1: Cloudflare Workers + D1 thay vì Supabase / Firebase

| Tiêu chí | Workers + D1 | Supabase free | Firebase Spark |
|---|---|---|---|
| Lâu dài miễn phí | Không pause | **Pause sau 7 ngày không hoạt động** | Không pause |
| SQL + thống kê | SQLite đầy đủ | Postgres đầy đủ | NoSQL, tổng hợp khó |
| Tìm kiếm | FTS5 có sẵn | Postgres FTS | Không có, cần dịch vụ ngoài |
| Độ trễ từ VN | Edge (Singapore/HK) | 1 region | Tốt |
| Giới hạn đáng lo | CPU 10 ms/request | 500 MB DB | 50k đọc/ngày |

**Chọn D1.** Hệ quả: (1) CPU 10 ms → không làm việc nặng ở server: TikZ render ở trình duyệt gia sư, PBKDF2 dùng WebCrypto native; (2) SQLite không có kiểu JSON riêng → lưu TEXT JSON, kiểm tra bằng `shared/validate.ts`; (3) khoá vào Cloudflare — giảm rủi ro bằng cách giữ SQL chuẩn, có thể chuyển sang Turso/libSQL.

### ADR-2: TikZ render một lần ở trình duyệt gia sư, lưu SVG

TikZ cần TeX. Phương án: (a) server LaTeX — không chạy được trên Workers, tốn tiền; (b) TikZJax ở mọi học sinh — mỗi lần mở bài tải vài MB WASM, chậm; (c) **TikZJax chỉ ở máy gia sư lúc soạn, lưu SVG vào `questions.figures`** (khoá = hash mã TikZ). Chọn (c): học sinh chỉ nhận SVG nhẹ, hiển thị tức thì. SVG luôn được làm sạch bằng DOMPurify trước khi chèn vào trang. Dự phòng: gia sư dán SVG xuất từ máy (dvisvgm) nếu TikZJax lỗi.

### ADR-3: Snapshot đề khi học sinh bắt đầu làm

Sửa câu hỏi sau khi giao không được làm đổi điểm bài đã nộp → `attempts.snapshot` lưu nội dung + đáp án + điểm tại thời điểm bắt đầu.

### ADR-4: Khích lệ tính từ lịch sử, không lưu bảng riêng

XP/cấp/chuỗi/huy hiệu = hàm thuần `computeRewards(lịch sử nộp)` → không lệch dữ liệu, đổi luật là áp dụng lại cho toàn bộ lịch sử.

### ADR-5: Nhập đề bằng định dạng `ex_test`

Giáo viên Toán Việt Nam quen soạn đề bằng gói `ex_test` (`\begin{ex}`, `\choice`, `\True`, `\loigiai`). Hỗ trợ dán nguyên khối → tạo hàng loạt câu, kèm xuất ngược ra `ex_test` để sao lưu.

## 5. Bảo mật

- Mật khẩu PBKDF2-SHA256 100k vòng + salt; khoá 15 phút sau 5 lần sai.
- JWT trong cookie HttpOnly/Secure/SameSite=Lax + header `X-Requested-With` chống CSRF; `token_version` để thu hồi phiên.
- Phân quyền theo vai trò và `canViewStudent` ở **mọi** endpoint đọc dữ liệu học sinh.
- Không bao giờ gửi đáp án/lời giải cho học sinh trước khi nộp.
- Nội dung LaTeX render qua KaTeX (`trust: false`), SVG qua DOMPurify; CSP chặn script lạ.
- Tài khoản gia sư tạo lần đầu bằng `SETUP_TOKEN` (secret), sau đó endpoint setup tự khoá.

## 6. Rủi ro & mở rộng

| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| Vượt CPU 10 ms (đăng nhập PBKDF2) | Lỗi 1102 khi đăng nhập | WebCrypto chạy native; nếu gặp → giảm vòng hoặc lên gói $5 |
| TikZJax CDN ngừng | Không soạn được hình mới | SVG cũ vẫn hiển thị; tự host bản `@drgrice1/tikzjax`; cho dán SVG |
| Mất dữ liệu | Nghiêm trọng | Time Travel 7 ngày + xuất JSON hàng tháng (nút trong trang Cài đặt) |
| Vượt 100k dòng ghi/ngày | Ghi lỗi tới 7h sáng VN | Tự lưu nháp debounce 3 s; ước lượng thực tế < 1% hạn mức |

**Lộ trình:** MVP (bản này) → v1: xuất đề ra PDF/LaTeX, ngân hàng đề theo chương SGK, thông báo Zalo/email → v2: nhiều gia sư, PWA offline.

## 7. Skill đã dùng

`code-workflow`, `system-design` (điều phối), `design-taste-frontend` (UI), `scientific-figure-making` (nguyên tắc biểu đồ: bảng màu ngữ nghĩa xanh = chính / xanh lá = tốt / đỏ = cần cải thiện, bỏ trục trên-phải, ghi số trực tiếp lên cột — áp dụng cho SVG trên web vì skill vốn dành cho matplotlib).
Dự phòng: `engineering:system-design`, `engineering:architecture`, `operations:risk-assessment` không gọi riêng — thiết kế, ADR và rủi ro được viết trực tiếp theo khung 7 bước.
