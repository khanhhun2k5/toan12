# Thiết kế v2: bảo mật, AI sinh đề, phiếu buổi học, báo cáo học phí

Ngày: 2026-11-27. Phạm vi: 6 yêu cầu mới trên nền hiện có (Cloudflare Workers + D1 + React).
Đã chốt với người dùng: AI dùng **Google Gemini**; phiếu **in + giao online**; báo cáo **theo tháng, từng học sinh**.

## 1. Phạm vi

| # | Chức năng | Ai dùng | Không làm |
|---|---|---|---|
| 1 | Bảo mật: chống dò mật khẩu theo IP, không khoá được tài khoản người khác, header HTTP | mọi người | WAF trả phí, 2FA |
| 2 | Trợ lý AI sinh câu hỏi/đề (Gemini) ngay trong trang Nhập | gia sư | AI tự chấm đúng sai, AI vẽ hình TikZ |
| 3 | Câu hỏi có **dạng bài** (dưới chủ đề), xem "đã dùng trong đề nào", lọc "chưa dùng" và "học sinh X chưa làm" | gia sư | phân loại tự động bằng AI |
| 4 | **Phiếu học tập** (làm trên lớp) gắn với buổi, in/lưu PDF | gia sư | tạo file PDF phía máy chủ |
| 5 | **Phiếu bài tập** (về nhà) gắn với buổi, tạo nhanh từ ngân hàng, giao online | gia sư, học sinh | |
| 6 | **Báo cáo học phí tháng** từng học sinh: buổi, ngày, nội dung, phiếu, điểm, tiền, tổng; xuất PNG và PDF | gia sư, phụ huynh nhận | thanh toán online |

## 2. Phi chức năng (giả định)
- 1 gia sư, ≤ 30 học sinh, ≤ 5 000 câu hỏi. Tải rất nhỏ: không cần cache hay queue.
- Gói free: Workers ≤ 50 truy vấn D1/request, CPU ngắn; lời gọi Gemini là I/O (không tính CPU).
- Gemini gói miễn phí giới hạn thấp (bên thứ ba đo được khoảng 5 lượt/phút, 20 lượt/ngày với Flash, tháng 10/2026; xem chính xác trong AI Studio). Máy chủ tự đặt trần lượt/ngày để không đốt hết hạn mức.

## 3. Dữ liệu (migration 0004)

```sql
ALTER TABLE questions ADD COLUMN subtopic TEXT NOT NULL DEFAULT '';   -- dạng bài
ALTER TABLE sessions ADD COLUMN class_exam_id TEXT REFERENCES exams(id);     -- phiếu học tập
ALTER TABLE sessions ADD COLUMN homework_exam_id TEXT REFERENCES exams(id);  -- phiếu bài tập
CREATE TABLE login_ip_attempts (ip TEXT PRIMARY KEY, fails INTEGER, window_start TEXT);
-- login_attempts đổi khoá thành (username, ip): sai mật khẩu từ máy kẻ xấu không khoá máy gia sư
CREATE TABLE ai_usage (day TEXT PRIMARY KEY, calls INTEGER);          -- trần lượt gọi AI/ngày
```
Thông tin nhận tiền (ngân hàng, số tài khoản, chủ tài khoản) lưu trong `settings` (key `payment_info`).

## 4. API mới

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/questions?subtopic=&usage=unused|used&notDoneBy=<hs>` | gia sư | lọc thêm; mỗi câu trả kèm `usedIn: {examId,title}[]` |
| GET | `/questions/topics` | gia sư | thêm danh sách dạng bài trong từng chủ đề |
| POST | `/ai/generate` | gia sư | `{topic, subtopic, counts{mcq,tf,short}, level, notes}` → `{questions: QuestionInput[], dropped}` |
| GET | `/ai/status` | gia sư | đã cấu hình khoá chưa, còn bao nhiêu lượt hôm nay |
| POST | `/exams/auto` | gia sư | tạo phiếu nhanh: chọn ngẫu nhiên câu theo chủ đề/dạng/số lượng, ưu tiên câu học sinh chưa làm |
| PUT | `/sessions/:id/sheets` | gia sư | gắn `classExamId`, `homeworkExamId` |
| GET | `/reports/fee?studentId&month` | gia sư | dữ liệu báo cáo học phí |

## 5. Kiến trúc

```mermaid
flowchart LR
  T[Gia sư - trình duyệt] -->|/api| W[Worker Hono]
  S[Học sinh] -->|/api| W
  W --> D[(D1)]
  W -->|x-goog-api-key, secret GEMINI_API_KEY| G[Gemini generateContent]
  T -->|window.print| P[PDF in phiếu, báo cáo]
  T -->|modern-screenshot| I[Ảnh PNG báo cáo]
```

- **AI**: Worker gọi REST `generateContent` (model đặt bằng biến `GEMINI_MODEL`, mặc định `gemini-3.8-flash`) với
  `generationConfig.responseFormat.text = { mimeType: APPLICATION_JSON, schema }`. Kết quả **luôn** qua `validateQuestion`;
  câu hỏng bị bỏ và đếm `dropped`. Câu AI đưa vào khung xem trước của trang Nhập để gia sư sửa, rồi lưu vào ngân hàng hoặc tạo đề
  (dùng lại luồng nhập đã có). Khoá API chỉ nằm ở Worker, trình duyệt không bao giờ thấy.
- **PDF**: trang in riêng `/t/print/exam/:id` (không khung điều hướng) + CSS `@media print`; nút "In / Lưu PDF" mở hộp thoại in của
  trình duyệt (chọn "Lưu dưới dạng PDF"). Công thức KaTeX và hình SVG giữ nét vector.
- **PNG**: `modern-screenshot` chụp khối báo cáo thành ảnh để gửi Zalo.

## 6. Quyết định (ADR ngắn)

**ADR-1: PDF bằng hộp thoại in của trình duyệt, không sinh PDF phía máy chủ hay jsPDF.**
| Tiêu chí | window.print + CSS in | jsPDF/html2canvas | PDF phía máy chủ |
|---|---|---|---|
| Chất lượng công thức | vector, nét | ảnh raster, mờ | cần render KaTeX trên server |
| Phụ thuộc mới | không | 2 thư viện lớn | trình duyệt headless (không có trên Workers free) |
| Thao tác | thêm 1 bước "Lưu PDF" | 1 bấm | 1 bấm |
Chọn: window.print. Đổi lại: người dùng bấm thêm "Lưu dưới dạng PDF".

**ADR-2: Phiếu = đề (bảng exams) gắn vào buổi bằng 2 cột.** Dùng lại toàn bộ trình sửa đề, giao bài, chấm, giám sát. Phương án bảng
`worksheets` riêng bị loại vì trùng logic.

**ADR-3: Khoá đăng nhập theo (tên đăng nhập, IP) + trần theo IP.** Trước đây khoá theo tên: kẻ xấu gõ sai 5 lần là khoá được gia sư.
Nay sai từ IP lạ chỉ khoá IP đó; mỗi IP tối đa 30 lần sai/15 phút trên mọi tài khoản. IPv6 được gộp theo dải /64 (một máy chủ
thường có cả dải để đổi địa chỉ liên tục). Thêm trần mềm 50 lần sai/15 phút cho mỗi tài khoản trên mọi IP để chặn dò phân tán.
Đánh đổi: nhiều người chung một IP công cộng (4G, wifi trường) có thể bị chặn lẫn nhau tối đa 15 phút; kẻ xấu dò phân tán có thể làm
tài khoản bị chặn tạm 15 phút, nhưng không dò được không giới hạn.

## 7. Rủi ro

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| AI ra đáp án sai | cao | hiển thị cảnh báo "kiểm tra lại đáp án", câu AI có thẻ `AI`, không tự lưu |
| Hết hạn mức Gemini miễn phí | trung bình | trần lượt/ngày, báo lỗi 429 rõ ràng, đổi model qua biến `GEMINI_MODEL` |
| Lộ khoá API | cao | chỉ là secret Worker, không trả về client, không ghi log |
| Prompt injection từ ô "yêu cầu thêm" | thấp | chỉ gia sư dùng; đầu ra vẫn qua validateQuestion; React/KaTeX `trust:false` không chạy HTML |
| In khác nhau giữa trình duyệt | thấp | CSS in đơn giản, thử Chrome/Edge |

## 8. Lộ trình
1. Migration 0004 + bảo mật đăng nhập + header.
2. Dạng bài + "đã dùng trong đề" + lọc.
3. AI sinh đề.
4. Phiếu buổi học + trang in + tạo phiếu nhanh.
5. Báo cáo học phí + PNG/PDF.
6. Test, review, deploy (`npx wrangler secret put GEMINI_API_KEY`).

## Skill đã dùng
`system-design` (điều phối), tra cứu `parallel-web-search` (Gemini API). Dự phòng: thiết kế lõi, ADR và rủi ro tự viết theo mẫu
thay cho `engineering:system-design`, `engineering:architecture`, `operations:risk-assessment`.
