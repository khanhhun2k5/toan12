# Giới hạn của kiến trúc và hướng tối ưu

Kiến trúc: một Cloudflare Worker (Hono) phục vụ cả API lẫn website React, dữ liệu trong một database D1 (SQLite). Hạn mức lấy từ tài liệu Cloudflare tháng 12/2026; số đo lấy trên dữ liệu mẫu (4 học sinh, 62 bài đã nộp).

## Hạn mức gói miễn phí

| Hạn mức | Con số | Mức dùng đo được |
|---|---|---|
| Lượt gọi Worker | 100.000 / ngày | Mỗi trang vài lượt |
| D1 đọc | 5 triệu dòng / ngày | Tổng quan 2.102 dòng/lần, Kết quả học tập 1.248 dòng/lần |
| D1 ghi | 100.000 dòng / ngày | Làm bài lưu nháp vài giây một lần |
| Dung lượng | 500 MB / database | Khoảng 1,8 KB bài làm và kết quả cho mỗi bài nộp |
| CPU | 10 ms / lượt gọi | **Đăng nhập khoảng 60 ms** (đo trên máy cá nhân) |
| Khôi phục | 7 ngày | Chưa có bản sao lưu ngoài Cloudflare |

## Giới hạn và cách xử lý với cùng công cụ

| Ưu tiên | Giới hạn | Cách tối ưu |
|---|---|---|
| 1 | Mất dữ liệu quá 7 ngày thì không lấy lại được | Cron Trigger xuất D1 sang R2 mỗi tuần |
| 2 | Băm mật khẩu (PBKDF2 100.000 vòng) có thể vượt 10 ms CPU khi đăng nhập | Theo dõi lỗi 1102 trong Workers Metrics; nếu có thì dùng gói trả phí. Không giảm số vòng băm |
| 3 | Hình TikZ phụ thuộc tikzjax.com | Đưa TikZJax vào `frontend/public`, tự phục vụ |
| 4 | Kiểm thử giao diện chưa nằm trong dự án | Thêm Playwright vào `frontend/`, chạy bằng GitHub Actions |
| 5 | Tổng quan quét lại kết quả từng câu mỗi lần mở, chậm dần theo số bài | Bảng `attempt_topic` ghi sẵn lúc nộp bài |
| 6 | Danh sách bài đã giao không phân trang | Phân trang theo `assigned_at` |
| 7 | Sửa câu hỏi không giữ bản cũ | Bảng `question_versions` |
| 8 | Mất mạng thì không mở được đề mới | Service worker (PWA) lưu sẵn đề đã mở |

## Khi nào mới cần đổi công cụ

Chưa cần ở quy mô một gia sư. Cân nhắc lại khi có nhiều gia sư dùng chung (cần tách dữ liệu theo trung tâm), cần làm bài cùng lúc theo thời gian thực, hoặc database gần 500 MB.
