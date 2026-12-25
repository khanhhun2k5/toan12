# Đặc tả giao diện (frontend)

**Design read:** ứng dụng học tập (product UI) cho học sinh 17–18 tuổi, phụ huynh và 1 gia sư; ngôn ngữ thiết kế tươi sáng, thân thiện, rõ ràng; nền Tailwind v4 + component tự viết, không dùng design system lớn.
**Dials:** DESIGN_VARIANCE 5 · MOTION_INTENSITY 5 · VISUAL_DENSITY 5 (học sinh) / 6 (gia sư).

## 1. Nền tảng

- React 19 + Vite + TypeScript, `react-router` v7 (chế độ thư viện, `createBrowserRouter`), `@tanstack/react-query` v5 (staleTime 30 s, cache giúp chuyển trang tức thì).
- Tailwind v4 qua `@tailwindcss/vite` (KHÔNG dùng postcss plugin cũ). Token màu định nghĩa bằng `@theme` trong `src/index.css`.
- Icon: `@phosphor-icons/react` duy nhất (weight "regular" mặc định, "fill" cho trạng thái chọn, "duotone" cho huy hiệu). Không vẽ SVG icon tay.
- Font: `@fontsource/be-vietnam-pro` (400/500/600/700) — thiết kế riêng cho dấu tiếng Việt, tránh lỗi dấu chồng của Inter/Geist. Số liệu dùng `font-variant-numeric: tabular-nums`.
- Công thức: `katex` (`renderToString`, `throwOnError: false`, `trust: false`, `strict: 'ignore'`). Chỉ import CSS KaTeX trong component MathText (tách chunk).
- SVG TikZ: `dompurify` với `USE_PROFILES: { svg: true, svgFilters: true }` trước khi `dangerouslySetInnerHTML`.
- Chuyển động: `motion` (`import { motion } from 'motion/react'`), luôn kiểm tra `useReducedMotion()`. Pháo giấy: `canvas-confetti` (tắt khi reduced motion).
- Lazy-load theo vai trò: `React.lazy` cho cụm trang tutor / student / parent; trang soạn câu hỏi và TikZJax lazy riêng.

## 2. Màu, chữ, hình khối

Nền lạnh (slate) + **một màu nhấn chính: xanh dương "Cobalt"** + màu ngữ nghĩa (theo bảng màu figure-making: xanh = chính, xanh lá = tốt, đỏ = cần cải thiện, vàng = thưởng).

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--color-bg` | `#F6F8FC` | `#0E1320` | nền trang |
| `--color-surface` | `#FFFFFF` | `#161D2E` | thẻ, panel |
| `--color-ink` | `#0F1B33` | `#E7ECF6` | chữ chính |
| `--color-muted` | `#5B6B86` | `#9AA8C2` | chữ phụ (đạt AA trên surface) |
| `--color-line` | `#E3E8F2` | `#26304A` | viền |
| `--color-primary` | `#1F5FD6` | `#6E9BFF` | nút chính, liên kết, đường biểu đồ chính |
| `--color-primary-soft` | `#E6EEFF` | `#1B2A4E` | nền chọn, badge |
| `--color-good` | `#1E9E5A` | `#4CD38A` | đúng, đúng hạn |
| `--color-good-soft` | `#DDF3DE` | `#15352A` | |
| `--color-bad` | `#D2483F` | `#FF7A70` | sai, quá hạn |
| `--color-bad-soft` | `#FBE3E0` | `#3E1E22` | |
| `--color-warn` | `#C77700` | `#FFB547` | nộp trễ, đang làm |
| `--color-reward` | `#F2B705` | `#FFD34D` | XP, sao, huy hiệu |

- Dark mode theo `prefers-color-scheme` (biến CSS đổi trong `@media (prefers-color-scheme: dark)`), có nút đổi tay lưu localStorage (`data-theme`).
- Bo góc: thẻ `rounded-2xl` (16px), nút + input `rounded-xl` (12px), chip/badge `rounded-full`. Không trộn khác.
- Bóng: chỉ `shadow-[0_1px_2px_rgb(15_27_51/0.06),0_8px_24px_-12px_rgb(31_95_214/0.18)]` cho thẻ nổi; còn lại dùng viền `--color-line`.
- Cỡ chữ: tiêu đề trang `text-2xl md:text-3xl font-bold tracking-tight`, tiêu đề thẻ `text-lg font-semibold`, thân `text-base leading-relaxed`. Nội dung câu hỏi `text-[17px] leading-8` (dễ đọc công thức).
- **Không dùng em-dash (—) hay en-dash (–) trong bất kỳ chuỗi hiển thị nào.** Không emoji trong UI (dùng icon Phosphor). Không eyebrow chữ hoa giãn cách trên mọi tiêu đề.

## 3. Bố cục

- `AppShell`: thanh bên trái (desktop ≥ 1024px, rộng 240px) / thanh tab dưới (mobile) theo vai trò; header 64px có tên người dùng, nút đổi giao diện sáng/tối, đăng xuất.
  - Gia sư: Tổng quan, Câu hỏi, Đề, Bài về nhà, Buổi học, Học sinh, Lương, Cài đặt.
  - Học sinh: Trang chủ, Bài tập, Thống kê.
  - Phụ huynh: Con của tôi (nếu 1 con thì vào thẳng trang của con).
- Nội dung `max-w-6xl mx-auto px-4 md:px-8 py-6`. Lưới dùng CSS Grid, mobile luôn 1 cột.
- Mọi danh sách có: skeleton khi tải (đúng hình dạng), trạng thái rỗng có hướng dẫn + nút hành động, lỗi hiển thị tại chỗ có nút "Thử lại".
- Form: nhãn phía trên ô, lỗi phía dưới ô màu `--color-bad`, không dùng placeholder thay nhãn.
- Nút nhấn có phản hồi `active:scale-[0.98]`, focus ring 2px `--color-primary` (offset 2px).

## 4. Component chính (thư mục `src/components`)

| Component | Mô tả |
|---|---|
| `MathText({ source, figures })` | Dùng `splitContent` từ `@toan12/shared`: text → escape HTML + xử lý `\textbf{}`, `\textit{}`, `\underline{}`, `\\` → `<br>`, dòng trống → đoạn mới, `itemize/enumerate` → list; math → KaTeX; tikz → SVG từ `figures[hash]` (làm sạch), thiếu SVG → khung "Hình chưa được render" + mã. Memo theo `source`. |
| `QuestionView({ q, index })` | Số câu ("Câu 3"), nhãn dạng + mức độ, nội dung, phương án. |
| `McqInput` | 4 nút lớn A–D (nội dung MathText), chọn → nền `primary-soft` + viền primary + icon check; bấm lại bỏ chọn. Phím tắt 1–4 / A–D. |
| `TfInput` | Bảng 4 hàng a) b) c) d), mỗi hàng 2 nút "Đúng" / "Sai" dạng segmented. |
| `ShortInput` | **4 ô vuông** 56×64px, mỗi ô 1 ký tự trong `0-9 , -`; tự nhảy ô, Backspace lùi ô, dán chuỗi tự chia; trên mobile hiện bàn phím ảo nhỏ gồm 0–9, "-", ",", xoá (vì bàn phím số điện thoại không có dấu "-"). |
| `ResultBadge` | đúng/sai/một phần với màu ngữ nghĩa + icon. |
| `StatusChip(status)` | màu theo `STATUS_LABELS`: pending=muted, in_progress=warn, submitted=good, late=warn, overdue=bad. |
| `XpBar`, `StreakFlame`, `BadgeGrid`, `PraiseList` | khu khích lệ. Huy hiệu chưa đạt hiển thị xám + mô tả cách đạt. |
| `ConfirmDialog`, `Toast` | tự viết, nhẹ. |

## 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện)

Theo nguyên tắc skill scientific-figure-making, chuyển sang web:
- Bỏ trục trên và phải; trục trái/dưới mảnh 1px `--color-line`; lưới ngang nét đứt rất nhạt, tối đa 5 vạch.
- Màu ngữ nghĩa cố định: điểm/series chính = primary; đạt (≥ 8 hoặc đúng hạn) = good; cần cải thiện (< 5, quá hạn) = bad; trễ = warn; trung tính = line/muted.
- Ghi giá trị trực tiếp trên cột/điểm cuối (không bắt người xem đoán theo trục). Tối đa 3 đường trên một biểu đồ.
- Responsive bằng `viewBox` + `width: 100%`; có `<title>`/`aria-label` mô tả và bảng số liệu ẩn cho trình đọc màn hình; tooltip khi hover/chạm.
- Các biểu đồ:
  1. `ScoreLineChart(timeline)`: điểm thang 10 theo ngày, điểm tròn màu theo ngưỡng, đường TB trượt 3 bài nét đứt, vùng 8–10 tô `good-soft` rất nhạt.
  2. `TypeBars(byType)`: 3 cột ngang tỉ lệ % theo dạng câu, ghi % ở cuối cột.
  3. `TopicBars(byTopic)`: cột ngang theo chủ đề, sắp xếp tăng dần (chủ đề yếu lên đầu), tối đa 8.
  4. `HomeworkDonut(homework)`: vòng tròn trạng thái BTVN + chú thích bên cạnh kèm số.
  5. `MonthlyBars(monthly)`: cột số buổi học theo tháng + đường điểm TB (trục phải riêng chỉ khi cần, ghi nhãn rõ).

## 6. Trang

### Chung
- `/login`: bố cục chia đôi (desktop): trái là form (tên đăng nhập, mật khẩu, nút "Đăng nhập"), phải là hình đồ thị SVG vẽ tại chỗ (không tải ảnh ngoài). Mobile chỉ form.
- `/setup`: tạo tài khoản gia sư lần đầu (mã thiết lập, tên đăng nhập, mật khẩu, tên hiển thị). Nếu `needsSetup=false` → chuyển `/login`.
- `/` → chuyển theo vai trò: `/t`, `/s`, `/p`.

### Gia sư `/t`
- `/t` Tổng quan: hàng số liệu (học sinh, BTVN chờ chấm/quá hạn, buổi tháng này, thu nhập tháng này), danh sách bài vừa nộp (điểm, thời gian), lối tắt "Soạn câu hỏi", "Tạo đề", "Ghi buổi học".
- `/t/questions`: ô tìm kiếm lớn (debounce 250 ms, không dấu), bộ lọc dạng / mức độ / chủ đề (chip), danh sách thẻ câu (xem trước MathText rút gọn 3 dòng), phân trang. Nút "Soạn câu mới", "Nhập từ LaTeX". Chọn nhiều câu → "Tạo đề từ các câu đã chọn".
- `/t/questions/new`, `/t/questions/:id`: editor 2 cột (desktop): trái là form (dạng câu dạng segmented, nội dung textarea mono có thanh chèn nhanh: `$ $`, `\frac{}{}`, `\sqrt{}`, `\int`, tikzpicture mẫu; phương án / mệnh đề; đáp án; lời giải; chủ đề (combobox gợi ý từ `/questions/topics`); mức độ; thẻ), phải là **xem trước trực tiếp** như học sinh thấy. Hình TikZ: nút "Render hình" gọi `renderTikz` (lazy TikZJax), hiển thị SVG, lưu vào `figures`; cho phép "Dán SVG" thủ công. Khi lưu, cảnh báo nếu còn hình chưa render.
  Mặc định soạn **trực quan** (`features/question-editor`): gõ chữ như Word, bấm công thức để sửa bằng MathLive; "Mã LaTeX" là lựa chọn phụ. Dữ liệu lưu vẫn là LaTeX.
- `/t/quick` **Ra đề nhanh**: học sinh + nội dung → gợi ý câu → đổi / sửa / bỏ từng câu → giao, trên một trang. Chưa tạo gì trước khi bấm Giao bài hoặc Chỉ lưu đề.
- `/t/import`: textarea dán mã `ex_test` + chủ đề/mức độ mặc định → "Phân tích" (dùng `parseExTest` ở client) → danh sách xem trước từng câu (lỗi đỏ, cảnh báo vàng) → render hình TikZ hàng loạt → "Lưu N câu" (`/questions/bulk`). Có khung hướng dẫn cú pháp ngắn.
- `/t/exams`: danh sách đề (tìm kiếm client không dấu). `/t/exams/new`, `/t/exams/:id`: builder: trái là ngân hàng câu (tìm/lọc, nút thêm), phải là đề hiện tại (kéo thả hoặc nút lên/xuống, ô điểm từng câu mặc định theo `DEFAULT_POINTS`, tổng điểm, nút "Chia đều thang 10"), tên, mô tả, thời gian. Nút "Giao bài" mở dialog chọn học sinh (nhiều), loại (BTVN/trên lớp), hạn nộp (datetime-local), ghi chú. Nút "Trình chiếu".
- `/t/present/:examId`: **chế độ dạy tại nhà học sinh**: toàn màn hình, chữ to (`text-2xl`), 1 câu/lần, phím ← →, nút "Hiện đáp án" (đáp án đúng sáng lên + pháo giấy nhỏ), "Hiện lời giải", đồng hồ bấm giờ tuỳ chọn.
- `/t/homework`: bảng theo dõi: lọc theo học sinh, trạng thái, loại; mỗi dòng: học sinh, đề, giao lúc, hạn, `StatusChip`, điểm, link xem bài. Đầu trang có thanh tổng hợp số lượng theo trạng thái (bấm để lọc).
- `/t/sessions`: chọn tháng; danh sách buổi theo ngày (thẻ: học sinh, giờ, chủ đề, nhận xét rút gọn, sao đánh giá); nút "Ghi buổi học" mở form (học sinh, ngày mặc định hôm nay, giờ, thời lượng, chủ đề, nội dung đã dạy, nhận xét cho phụ huynh, tinh thần 1–5 sao, trạng thái học/huỷ).
- `/t/students`: tab Học sinh / Phụ huynh, tìm kiếm, thêm (form tạo tài khoản: tên hiển thị, tên đăng nhập gợi ý tự động không dấu, mật khẩu ngẫu nhiên có nút sao chép), sửa, khoá, đặt lại mật khẩu, liên kết phụ huynh ↔ học sinh.
- `/t/students/:id`: hồ sơ HS: XP/cấp/chuỗi/huy hiệu, nút "Gửi lời khen" (chọn sticker + lời nhắn), 5 biểu đồ, danh sách bài, danh sách buổi học.
- `/t/salary`: chọn tháng; thẻ lớn tổng tiền + số buổi; bảng từng học sinh (số buổi × đơn giá = thành tiền, công tắc "Đã thanh toán"); biểu đồ cột thu nhập 12 tháng; nút "Sao chép tin nhắn báo học phí" (văn bản gọn gửi qua Zalo: "Học phí tháng 11/2026 của em X: 8 buổi × 200.000đ = 1.600.000đ").
- `/t/settings`: đơn giá mỗi buổi, đổi mật khẩu, "Xuất toàn bộ câu hỏi (ex_test .tex)" (tạo file ở client bằng `toExTest`).

### Học sinh `/s`
- `/s` Trang chủ: lời chào theo giờ ("Chào buổi tối, Minh"), thẻ cấp độ + `XpBar` + `StreakFlame`, "Bài cần làm" (sắp xếp theo hạn, hạn < 24 h tô warn, nút "Làm bài"), lời khen mới nhất của thầy/cô, lưới huy hiệu.
- `/s/do/:assignmentId`: trang làm bài tập trung: header dính (tên đề, đồng hồ đếm ngược nếu có thời gian, tiến độ "12/22 câu"), điều hướng nhanh bằng lưới số câu (đã làm = primary-soft), câu hỏi chia 3 phần theo dạng (Phần I/II/III), tự lưu nháp (debounce 3 s + khi rời trang, hiện "Đã lưu"), lưu cả localStorage để không mất khi rớt mạng. Nút "Nộp bài" → dialog xác nhận (cảnh báo còn N câu chưa làm). Hết giờ → tự nộp.
  Nút "Tạm dừng" (nếu gia sư cho phép): đề bị ẩn, đồng hồ dừng, không giám sát; bấm "Làm tiếp" để quay lại.
- `/s/result/:attemptId`: điểm lớn đếm số lên (motion), lời khích lệ `encouragement()`, XP cộng thêm, huy hiệu mới (dialog mở khoá có hiệu ứng), pháo giấy nếu ≥ 8; danh sách câu: đáp án em chọn vs đáp án đúng, `ResultBadge`, lời giải (thu gọn được). Lọc "Chỉ câu sai".
- `/s/stats`: các biểu đồ của chính em + lịch sử bài.

### Phụ huynh `/p`
- `/p`: thẻ từng con (tên, điểm gần nhất, BTVN chưa làm, chuỗi, cấp).
- `/p/print/:assignmentId`: in đề của con (A4 / PDF). Đáp án chỉ có sau khi con nộp.
- `/p/child/:id`: tab "Tổng quan" (biểu đồ, huy hiệu, lời khen của gia sư), "Bài về nhà" (danh sách + trạng thái + xem bài làm), "Buổi học" (nhật ký: ngày, nội dung đã dạy, nhận xét, sao tinh thần), "Học phí" (chọn tháng: số buổi, thành tiền, đã/chưa thanh toán).

## 6b. Quy tắc trải nghiệm bắt buộc

- Chữ tương phản ≥ 4.5:1; viền ô nhập và nút phụ dùng token `control` (≥ 3:1), `line` chỉ để ngăn cách trang trí.
- Vùng chạm ≥ 44px trên màn hình cảm ứng (`pointer-coarse:`). Thanh dưới điện thoại tối đa 5 ô, mục ít dùng đặt `more: true`.
- Trang có form dài dùng `useUnsavedGuard`. Lỗi hiện 12 giây và luôn đóng được.
- Bảng nhiều cột phải có dạng thẻ dưới 768px. Mỗi trang có tiêu đề riêng (`PageHeader` tự đặt).

## 7. Hiệu năng

- Prefetch dữ liệu khi hover liên kết chính (`queryClient.prefetchQuery`).
- Cập nhật lạc quan (optimistic) cho chọn đáp án, công tắc thanh toán.
- Danh sách câu hỏi: render MathText chỉ khi vào viewport (IntersectionObserver).
- Ảnh có `width/height` để CLS ≈ 0; font `font-display: swap`.
