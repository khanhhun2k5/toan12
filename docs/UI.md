# Đặc tả giao diện (frontend)

**Design read:** ứng dụng học tập (product UI) cho học sinh 17–18 tuổi, phụ huynh và 1 gia sư; ngôn ngữ thiết kế tươi sáng, thân thiện, rõ ràng; nền Tailwind v4 + component tự viết, không dùng design system lớn.
**Dials:** DESIGN_VARIANCE 5 · MOTION_INTENSITY 5 · VISUAL_DENSITY 5 (học sinh) / 6 (gia sư).

## 1. Nền tảng

- React 19 + Vite + TypeScript, `react-router` v7 (chế độ thư viện, `createBrowserRouter`), `@tanstack/react-query` v5 (staleTime 30 s, cache giúp chuyển trang tức thì).
- Tailwind v4 qua `@tailwindcss/vite` (KHÔNG dùng postcss plugin cũ). Token màu định nghĩa bằng `@theme` trong `src/index.css`.
- Icon: `@tabler/icons-react` (MIT, nét mảnh, có sẵn icon toán). Chỉ import từ `src/components/icons.tsx`; icon mới thì thêm vào `components/tabler.ts` rồi bọc ở `icons.tsx`. `weight`: "regular" mặc định, "fill" cho trạng thái chọn, "duotone" cho hình trang trí. Không vẽ SVG icon tay.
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

Token `nav`, `focus` (thanh menu trên, mục được làm nổi trên biểu đồ): xem giá trị trong `src/index.css`.

- Dark mode theo `prefers-color-scheme` (biến CSS đổi trong `@media (prefers-color-scheme: dark)`), có nút đổi tay lưu localStorage (`data-theme`).
- Bo góc: thẻ `rounded-2xl` (16px), nút + input `rounded-xl` (12px), chip/badge `rounded-full`. Không trộn khác.
- Bóng: chỉ `shadow-[0_1px_2px_rgb(15_27_51/0.06),0_8px_24px_-12px_rgb(31_95_214/0.18)]` cho thẻ nổi; còn lại dùng viền `--color-line`.
- Cỡ chữ: chỉ dùng 12, 14, 16, 20, 24px (`text-xs`, `text-sm`, `text-base`, `text-xl`, `text-2xl`); phân cấp thêm bằng độ đậm và màu, không thêm cỡ lẻ. Ngoại lệ: nội dung câu hỏi `text-[17px] leading-8`, điểm lớn ở trang kết quả, màn chúc mừng, tờ in và báo cáo.
- Mỗi vùng chỉ một nút xanh đậm. Nút lặp lại ở từng hàng dùng kiểu viền; xoá nằm trong hộp mở từ nút ba chấm hoặc hộp sửa.
- **Không dùng em-dash (—) hay en-dash (–) trong bất kỳ chuỗi hiển thị nào.** Không emoji trong UI (dùng icon trong `components/icons.tsx`). Không eyebrow chữ hoa giãn cách trên mọi tiêu đề.

## 3. Bố cục

**Nguyên tắc: không phải cuộn trang.** Từ 1024px rộng và 540px cao trở lên (biến thể `fit:` trong `index.css`, hook `useNoScroll`), mọi thứ của một trang nằm trong một màn hình. Nhỏ hơn thì xếp dọc như điện thoại và danh sách vẫn chia trang.

**Điện thoại** (biến thể `phone:`, ngược với `fit:`):

- Đầu trang một dòng: tiêu đề, một nút chính, nút lọc 44px ở góc. Từ hai nút trở lên thành một hàng nút đều nhau.
- Bộ lọc mở trong hộp trượt từ đáy (`SidePanel` dùng `Dialog`), có số bộ lọc đang bật. `panel.phone: false` khi trang đã có sẵn nội dung đó.
- Trang soạn và trang xem từng câu dùng `stickyActions`: nút chính dính ở đáy, ngay trên thanh dưới (`--tabbar`).
- Lịch buổi học thu gọn: mỗi buổi một chấm màu theo học sinh, bấm ngày để xem chi tiết. Tháng chọn ngay trong trang (`PhoneMonth`).
- Danh sách: mỗi mục một thẻ một hàng; việc ít dùng (in, trình chiếu, xoá đề) nằm trong hộp mở từ nút ba chấm.
- Hộp thoại dưới 640px trượt lên từ đáy, nút chia đều bề ngang, chừa vùng an toàn của máy.
- Thanh dưới ẩn khi vai trò chỉ có một mục (phụ huynh).

- `AppShell`: menu nằm ngang ở **trên cùng** (nền xanh đậm), có nút sáng/tối và đăng xuất. Điện thoại dùng thanh tab dưới.
  - Gia sư: Trang chủ, Buổi học, Bài tập (nhóm xổ xuống: Ra đề nhanh, Bài đã giao, Đề, Câu hỏi), Học sinh, Lương; Cài đặt là icon góc phải. Điện thoại: 4 mục đầu và Thêm.
- Ngày giờ luôn viết `dd/MM/yyyy HH:mm` (24 giờ, giờ Việt Nam) qua `lib/format.ts`. Chọn ngày bằng `DatePicker`, chọn giờ bằng `TimeSelect` (tuần bắt đầu từ T2); không dùng `<input type="date|time|datetime-local">`.
- Lịch buổi học (`SessionMonth`): cột của thứ có dạy rộng hơn, mỗi học sinh một màu kèm tên, ngày trong lịch cố định hiện "Lịch dạy" hoặc "Chưa ghi" (14 ngày gần đây).
  - Học sinh: Trang chủ, Bài tập, Kết quả.
  - Phụ huynh: Con của tôi (nếu 1 con thì vào thẳng trang của con).
- `Page` (`components/layout.tsx`): dải **bên trái** chứa bộ lọc (`Slicer`, `PanelField`), thu nhỏ / mở rộng được và nhớ lựa chọn; tiêu đề, tab, nút hành động trên một dòng; phần còn lại là nội dung.
- Danh sách dài: `Fit` đo khung rồi tự chia trang. Máy chủ chia trang thì dùng `useFitRows` để hỏi đúng số dòng.
- Danh sách câu hỏi: xem **từng câu** bằng `NumberStrip` và `StepButtons`.
- Nội dung quá dài (hình lớn, lời giải dài) chỉ cuộn trong thẻ của nó (`FILL_SCROLL`), cuối khung đặt `ScrollMore` để hiện nút mũi tên khi còn nội dung bên dưới.
- Biểu đồ tự co theo chiều cao khung (`useSize`). Biến thể `short:` bớt chữ phụ khi màn hình cao dưới 640px.
- Kiểm tra ở 1280x585, 1366x650, 1536x730, 1920x950 và 390x844.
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
| `XpBar`, `StreakFlame`, `AchievementCard`, `PraiseList` | khu khích lệ. 149 thành tựu chia 33 nhóm, 4 loại (Chăm chỉ, Điểm số, Kiến thức, Bứt phá); mỗi nhóm hiện huy chương cao nhất đã đạt và tiến độ tới mốc sau, chưa đạt thì xám. Nhóm bậc cao lên trước; trang chủ học sinh chỉ hiện 10 nhóm đầu, mục Khích lệ chia trang. Nút "Xem tất cả" mở đủ mọi mốc, lọc theo loại. |
| `Medal` | huy chương 2D, khung cầu kỳ dần theo 5 bậc: Đồng, Bạc, Vàng, Bạch kim, Huyền thoại. Luôn kèm tên bậc bằng chữ, không chỉ dựa vào màu. Hình ở giữa lấy từ `icons.tsx`. |
| `AchievementShow` | màn chúc mừng toàn màn hình, chiếu lần lượt từ bậc thấp tới cao, cái sau luôn lớn hơn cái trước. Tắt chuyển động khi người dùng chọn giảm chuyển động. |
| `ScoreDistribution` | biểu đồ tần số theo khoảng 1 điểm, hộp tứ phân vị và bảng số đặc trưng. `Histogram` dùng chung cho dashboard và báo cáo tháng. |
| `ConfirmDialog`, `Toast` | tự viết, nhẹ. |

## 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện)

Theo nguyên tắc skill scientific-figure-making, chuyển sang web:
- Bỏ trục trên và phải; trục trái/dưới mảnh 1px `--color-line`; lưới ngang rất nhạt.
- Mỗi biểu đồ một màu chính (primary), chỉ **một** mục được làm nổi bằng `--focus` (cam). Không đặt đỏ cạnh xanh lá để phân biệt nhóm; luôn kèm số, icon hoặc mũi tên.
- Tên biểu đồ là danh từ, không khẳng định, không phụ đề. Cách tính để trong nút i (`InfoTip`).
- Ghi giá trị trực tiếp lên cột/điểm cuối. Có bảng số liệu ẩn cho trình đọc màn hình, đặt trong một thẻ `div.sr-only` (đặt `sr-only` thẳng lên `table` làm trang bị tràn ngang).
- Phần tử `sr-only` nằm trong khung `overflow-x-auto` thì khung đó phải có `relative`.

### Dashboard kết quả học tập (`features/learning/LearningDashboard.tsx`)

Dùng chung cho gia sư, học sinh, phụ huynh; khác nhau ở nút hành động. Tính toán nằm ở `shared/src/analytics.ts`, chạy trên trình duyệt nên đổi bộ lọc không gọi máy chủ.

| Khối | Trả lời câu hỏi | Tương tác |
|---|---|---|
| Bộ lọc | Kỳ nào, loại bài nào | Lưu trên địa chỉ: `ky`, `loai`, `cd` |
| 4 chỉ số | Đang ở đâu | Mũi tên so với kỳ liền trước |
| Điểm từng bài | Đang lên hay xuống | Tooltip; bấm điểm để mở bài |
| Phân phối điểm | Điểm tập trung ở khoảng nào, có đều không | Tooltip; đủ trung bình, trung vị, Q1, Q3, thấp nhất, cao nhất, khoảng biến thiên, khoảng tứ phân vị, độ lệch chuẩn, số bài từ 8 điểm |
| Trọng tâm | Cần làm gì | Nút: gia sư ra đề ôn, học sinh / phụ huynh xem câu sai |
| Điểm mất theo chủ đề | Mất điểm ở đâu | Bấm chủ đề xem dạng bài, rồi mở bài chỉ hiện câu sai |
| Dạng câu và mức độ | Yếu ở kiểu câu nào | Tooltip |
| Nhịp học | Có đều không | Tooltip |

Quy ước số: mục tiêu 8 điểm; chủ đề dưới 3 câu không kết luận; đường xu hướng khớp trên tối đa 12 bài gần nhất, cần ít nhất 5 bài. **Không dự báo điểm.**

## 6. Trang

### Chung
- `/login` (`features/auth/AuthLayout.tsx`): một thẻ ở giữa, chỉ dẫn quên mật khẩu ở dải nhạt đáy thẻ. Nền là giấy kẻ ô và dải đồ thị hình sin, SVG tính tại chỗ (không tải ảnh ngoài). Logo góc trái, nút EN và sáng/tối góc phải; điện thoại giữ nguyên bố cục.
  Ô nhập dùng `AuthInput`: icon ở đầu, nút hiện / ẩn mật khẩu, báo Caps Lock. Đăng nhập sai thì bôi đen mật khẩu để gõ lại.
- `/setup`: tạo tài khoản gia sư lần đầu (mã thiết lập, tên đăng nhập, mật khẩu, tên hiển thị). Nếu `needsSetup=false` → chuyển `/login`.
- `/` → chuyển theo vai trò: `/t`, `/s`, `/p`.

### Gia sư `/t`
- **Dải trái chỉ để lọc hoặc chọn nguồn câu.** Ô nhập, nút tạo và sửa nằm ở khung bên phải của trang, không mở hộp thoại.
- Thanh tiêu đề có ô tìm kiếm (`TopSearch`, Ctrl K): người, đề, bài đã giao, buổi học, câu hỏi, trang; gõ không dấu. Màn hình hẹp chỉ hiện nút kính lúp, bấm thì ô tìm phủ thanh tiêu đề.
- `/t` Trang chủ: lọc theo dấu hiệu và học sinh; tình hình từng học sinh; bài sắp đến hạn; hàng số liệu (học sinh, BTVN chờ chấm/quá hạn, buổi tháng này, thu nhập tháng này), danh sách bài vừa nộp (điểm, thời gian), lối tắt "Soạn câu hỏi", "Tạo đề", "Ghi buổi học".
- `/t/questions`: bộ lọc ở dải trái (tìm không dấu, chủ đề, dạng bài, loại câu, mức độ, trong đề, học sinh chưa được giao); danh sách gọn bên trái, nội dung + đáp án + lời giải + các đề đang dùng câu đó bên phải. Chọn nhiều câu để tạo đề.
- `/t/questions/new`, `/t/questions/:id`: trái là form chia tab Đề bài, Lời giải, Hình; phải là phân loại (chủ đề, dạng bài, mức độ, thẻ) và xem trước như học sinh thấy.
  Mặc định soạn **trực quan** (`features/question-editor`): gõ chữ như Word, bấm công thức để sửa bằng MathLive; "Mã LaTeX" là lựa chọn phụ. Dữ liệu lưu vẫn là LaTeX. Nút công thức khai báo ở `palette.ts`, chia nhóm và tìm được không dấu; mẫu mới phải qua `shared/test/formulaPalette.test.ts` (KaTeX, Temml, lưu rồi mở lại). Từ gõ tắt tiếng Việt (can, vec, goc) ở `SHORTCUTS`.
- `/t/quick` **Ra đề nhanh**: học sinh + nội dung → câu → đổi / sửa / bỏ từng câu → giao, trên một trang: câu ở bên trái, hai thẻ Nội dung đề và Giao bài ở bên phải. Nguồn câu: "Câu mới" (mặc định, sinh trên trình duyệt bằng `@toan12/shared/generator`) hoặc "Ngân hàng". Nút "Đề thi thử 22 câu" theo cấu trúc 12 + 4 + 6. Chưa tạo gì trước khi bấm Giao bài hoặc Chỉ lưu đề; lúc đó câu mới mới vào ngân hàng, thẻ `Sinh tự động`. Mở từ buổi học (`?session=`) thì đề tự gắn vào buổi.
- `/t/import`: trái dán mã `ex_test`, phải là tên đề, số phút, chủ đề và mức độ mặc định → "Phân tích" (dùng `parseExTest` ở client) → danh sách xem trước từng câu (lỗi đỏ, cảnh báo vàng) → render hình TikZ hàng loạt → "Lưu N câu" (`/questions/bulk`). Có khung hướng dẫn cú pháp ngắn.
- `/t/exams`: danh sách đề (tìm kiếm client không dấu). `/t/exams/new`, `/t/exams/:id`: builder: trái là ngân hàng câu (tìm/lọc, nút thêm), phải là đề hiện tại (kéo thả hoặc nút lên/xuống, ô điểm từng câu mặc định theo `DEFAULT_POINTS`, tổng điểm, nút "Chia đều thang 10"), tên, mô tả, thời gian. Nút "Giao bài" mở dialog chọn học sinh (nhiều), loại (BTVN/trên lớp), hạn nộp (datetime-local), ghi chú. Nút "Trình chiếu".
- `/t/present/:examId`: **chế độ dạy tại nhà học sinh**: toàn màn hình, chữ to (`text-2xl`), 1 câu/lần, phím ← →, nút "Hiện đáp án" (đáp án đúng sáng lên + pháo giấy nhỏ), "Hiện lời giải", đồng hồ bấm giờ tuỳ chọn.
- `/t/homework`: bảng bài đã giao; dải trái lọc theo học sinh, trạng thái, loại bài (có số lượng).
- `/t/sessions`: lịch cả tháng (`SessionMonth`), buổi đang chọn sửa trực tiếp và tự lưu (`SessionEditor`): thẻ Thông tin và thẻ Phiếu; dải trái chọn tháng, học sinh, trạng thái. Khung bên phải cũng là nơi ghi buổi mới (`SessionCreate`; bấm một ngày trống đã qua là ghi luôn, đổi ngày vẫn giữ chữ đang gõ) và đặt lịch cố định. Phiếu không phân loại, mỗi phiếu hiện hạn nộp và kết quả.
- `/t/salary`: học phí từng em trong tháng và bảng thu học phí 12 tháng (`PaymentGrid`: hàng là học sinh, cột là tháng); dải trái có 12 ô tháng kèm dấu đã thu / chưa thu, và chọn học sinh.
- `/t/report/:studentId/:month`: tình hình học tập trong tháng (`MonthReport`), các buổi học, học phí, mã QR nhận tiền (`PaymentQrForm`, có cả ở Cài đặt). Chọn được font chữ (danh sách `TEXT_FONTS`, nhớ riêng với font in đề), áp dụng cho cả ảnh và PDF.
- `/t/questions` và soạn đề: hai cách lấy câu, Theo đề (mặc định, `ExamPicker`) và Cả ngân hàng (bộ lọc chủ đề, dạng bài, mức độ).
- `/t/students`: tab Học sinh / Phụ huynh, tìm kiếm, thêm (form tạo tài khoản: tên hiển thị, tên đăng nhập gợi ý tự động không dấu, mật khẩu ngẫu nhiên có nút sao chép), sửa, khoá, xoá, đặt lại mật khẩu, liên kết phụ huynh ↔ học sinh. Xoá học sinh đã có dữ liệu: hộp thoại liệt kê những gì sẽ mất, gợi ý khoá, bắt gõ lại tên.
- `/t/students/:id`: hồ sơ HS: nút "Ra đề cho học sinh này", "Gửi lời khen"; tab Kết quả (dashboard), Bài đã giao, Buổi học, Khích lệ.
- `/t/salary`: chọn tháng; thẻ lớn tổng tiền + số buổi; bảng từng học sinh (số buổi × đơn giá = thành tiền, công tắc "Đã thanh toán"); biểu đồ cột thu nhập 12 tháng; nút "Sao chép tin nhắn báo học phí" (văn bản gọn gửi qua Zalo: "Học phí tháng 11/2026 của em X: 8 buổi × 200.000đ = 1.600.000đ").
- `/t/settings`: đơn giá mỗi buổi, đổi mật khẩu, "Xuất toàn bộ câu hỏi (ex_test .tex)" (tạo file ở client bằng `toExTest`).

### Học sinh `/s`
- `/s` Trang chủ: lời chào theo giờ ("Chào buổi tối, Minh"), thẻ cấp độ + `XpBar` + `StreakFlame`, "Bài cần làm" (sắp xếp theo hạn, hạn < 24 h tô warn, nút "Làm bài"), lời khen mới nhất của gia sư, thẻ thành tựu.
- `/s/do/:assignmentId`: trang làm bài tập trung, mỗi lần một câu; đầu trang có đồng hồ, số câu đã làm, dãy số câu; tự lưu nháp. Vào lại thì mở câu chưa làm đầu tiên.
  Nút "Tạm dừng" (nếu gia sư cho phép): đề bị ẩn, đồng hồ dừng, không giám sát; bấm "Làm tiếp" để quay lại.
- `/s/result/:attemptId`: dải trái có điểm, XP, lọc câu sai, dãy số câu tô đúng/sai; giữa là câu đang xem và đáp án; phải là lời giải. Thành tựu mới mở màn chúc mừng toàn màn hình (`AchievementShow`), pháo giấy nếu từ 8 điểm.
- `/s/stats`: dashboard kết quả của chính em.

### Phụ huynh `/p`
- `/p`: thẻ từng con (tên, điểm gần nhất, BTVN chưa làm, chuỗi, cấp).
- `/p/print/:assignmentId`: in đề của con (A4 / PDF). Đáp án chỉ có sau khi con nộp.
- Trang in đề (gia sư và phụ huynh) chọn được font chữ và font công thức, nhớ trên trình duyệt. Font do website tự phục vụ nên bản in giống nhau trên mọi máy: danh sách ở `lib/printFonts.ts`, tệp và giấy phép ở `assets/print-fonts/`. LaTeX dùng KaTeX, các font công thức khác dùng Temml (MathML) rồi chỉnh lại khoảng cách, gạch đầu, dấu căn ở `lib/mathmlPolish.ts`. Gia sư có thể dùng tệp MTPro2 của mình (`lib/ownMathFont.ts`), tệp chỉ lưu trong trình duyệt.
- Báo cáo gửi phụ huynh chia cột theo bề ngang tờ báo cáo (`@container`, `@lg:`), không theo màn hình. Lưới chứa chữ phải khai báo `grid-cols-1` hoặc `minmax(0,1fr)` để tên chủ đề dài tự xuống dòng thay vì tràn lề.
- `/p/child/:id`: tab Kết quả, Bài tập, Buổi học, Khích lệ, Học phí (số tiền, trạng thái và lịch các buổi trong tháng).

## 6b. Quy tắc trải nghiệm bắt buộc

- Chữ tương phản ≥ 4.5:1; viền ô nhập và nút phụ dùng token `control` (≥ 3:1), `line` chỉ để ngăn cách trang trí.
- Vùng chạm ≥ 44px trên màn hình cảm ứng (`pointer-coarse:`). Thanh dưới điện thoại tối đa 5 ô, mục ít dùng đặt `more: true`.
- Trang có form dài dùng `useUnsavedGuard`. Lỗi hiện 12 giây và luôn đóng được.
- Bảng nhiều cột phải có dạng thẻ dưới 768px. Mỗi trang có tiêu đề riêng (`Page` tự đặt).
- **Không mất chữ đang gõ:** trang có form dài dùng `useUnsavedGuard`; rời trang, đóng tab hay đăng xuất đều hỏi lại.
- **Hoàn tác thay cho hỏi trước** với việc bỏ câu, sinh đề khác, đóng khung ghi buổi: `toast.success(text, undo)`, nút hiện 8 giây.
- **Báo trùng, không chặn:** ghi hai buổi cùng ngày cho một em, giao lại đề đã giao.
- **Quay lại đúng chỗ:** trang Kết quả về trang vừa xem kèm bộ lọc (`lib/place.ts`); danh sách truyền `remember` cho `Fit` để giữ số trang.

## 7. Hiệu năng

- Prefetch dữ liệu khi hover liên kết chính (`queryClient.prefetchQuery`).
- Cập nhật lạc quan (optimistic) cho chọn đáp án, công tắc thanh toán.
- Danh sách câu hỏi: render MathText chỉ khi vào viewport (IntersectionObserver).
- Ảnh có `width/height` để CLS ≈ 0; font `font-display: swap`.
