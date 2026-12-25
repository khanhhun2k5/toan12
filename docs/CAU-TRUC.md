# Cấu trúc dự án: hiện tại và đề xuất

Ngày: 2026-12-25. Phần "Đề xuất" **chưa di chuyển file nào**, trừ hai thư mục `features/` đã tạo khi làm chức năng mới.

## 1. Vấn đề của cấu trúc hiện tại

- `routes/tutor/` chứa gần 20 file nằm phẳng: trang, hộp thoại và đoạn dùng chung lẫn vào nhau (`AssignDialog`, `AiPanel`, `SessionSheets`, `OralReviews` không phải trang).
- Trang của vai trò này mượn trang của vai trò khác: gia sư và phụ huynh import `routes/student/Result`.
- `lib/api.ts`, `shared/src/types.ts` gom mọi nghiệp vụ vào một file, sửa gì cũng chạm vào.
- `backend/src/routes/exams.ts`, `attempts.ts` vừa đọc request vừa viết SQL vừa xử lý nghiệp vụ.
- `exams/` trộn file nguồn, file sinh ra (`_out/`, `.web.json`, `.html`) và bảng ma trận.
- `graphify-out/` là kết quả của công cụ, nằm ngay ở gốc dự án.

## 2. Cây đề xuất

Dấu `+` là mới, `*` là đã làm trong đợt này, `<-` là chuyển từ đâu.

```
toan12/
├─ shared/src/                      Luật nghiệp vụ thuần, chạy được ở cả hai phía
│  ├─ types/                        + tách types.ts
│  │  ├─ question.ts  exam.ts  attempt.ts  student.ts  salary.ts
│  ├─ latex.ts                      Tách nội dung, đọc/ghi ex_test
│  ├─ richText.ts                   * LaTeX <-> trình soạn trực quan
│  ├─ grading.ts  validate.ts  rewards.ts
│  ├─ generator/                   sinh câu hỏi không dùng AI: core (dựng câu, định dạng), calculus, geometry, algebra, data, extra (khuôn theo chủ đề), index (chọn khuôn, ghép đề)
│
├─ backend/
│  ├─ migrations/                   0001 ... 0006_session_sheets.sql *
│  └─ src/
│     ├─ routes/                    Chỉ đọc request, kiểm quyền, trả response
│     ├─ services/                  Nghiệp vụ + SQL
│     │  ├─ exams.ts                + <- phần SQL trong routes/exams.ts
│     │  ├─ questionPicker.ts       * chọn câu, dùng cho Ra đề nhanh và Tạo phiếu nhanh
│     │  └─ attempts.ts             Làm bài, tạm dừng, chấm
│     ├─ middleware/  lib/
│
├─ frontend/src/
│  ├─ app/                          + main, router, AppShell, auth
│  ├─ pages/                        <- routes/, mỗi file đúng một địa chỉ
│  │  ├─ tutor/  student/  parent/  common/
│  ├─ features/                     Khối chức năng nhiều trang cùng dùng
│  │  ├─ question-editor/           * RichEditor, FormulaDialog, QuestionForm, QuestionEditDialog
│  │  ├─ assign/                    * AssignFields (+ <- AssignDialog)
│  │  ├─ exam-taking/               + <- DoExam, examGuard, inputs
│  │  ├─ results/                   + <- student/Result (3 vai trò cùng dùng)
│  │  ├─ print/                     + <- ExamSheet, PrintExam, PrintAssignment
│  │  ├─ sessions/                  + <- SessionSheets, OralReviews
│  │  └─ ai/                        + <- AiPanel
│  ├─ components/                   Thành phần không biết nghiệp vụ: ui, Dialog, Toast, MathText, charts/
│  └─ lib/
│     ├─ api/                       + tách api.ts theo nhóm, client.ts giữ phần gọi mạng
│     └─ format, hooks, tikz, unsaved *
│
├─ content/                         <- exams/
│  ├─ sources/                      .yaml, .tex do người viết
│  └─ generated/                    .web.json, .html, _out/ do script sinh, sinh lại được
├─ scripts/                         yaml_to_web.py, seed-exam.mjs
└─ docs/
```

Quy tắc phụ thuộc: `pages -> features -> components -> lib -> shared`. Không import ngược, không import chéo giữa hai trang.

## 3. Thứ tự nên làm

Mỗi bước là một lần sửa riêng, chạy lại typecheck và toàn bộ test trước khi sang bước sau.

1. Commit các thay đổi hiện tại lên một nhánh Git riêng trước khi di chuyển file, để luôn có điểm quay lại.
2. Chuyển `Result`, `AssignDialog`, `ExamSheet`, `AiPanel` vào `features/`.
3. Tách SQL của `routes/exams.ts` sang `services/exams.ts`.
4. Tách `lib/api.ts` và `types.ts`, giữ file cũ làm nơi export lại để không phải sửa mọi import một lúc.
5. Chuyển `exams/` thành `content/`, sửa đường dẫn trong `scripts/` và `shared/test/exam-files.test.ts`.

## 4. Chỗ khác nên sửa

| Mức | Việc | Lý do |
|---|---|---|
| Cao | Commit thường xuyên, sao lưu D1 định kỳ (`wrangler d1 export`) | Mất máy hoặc xoá nhầm là mất ngân hàng câu |
| Cao | Test đầu-cuối cho làm bài, tạm dừng, nộp bài | Hiện chỉ test được API, chưa có test giao diện trong dự án |
| Vừa | Render TikZ không phụ thuộc `tikzjax.com` | Dịch vụ ngoài ngừng là không render được hình mới |
| Vừa | Lịch sử phiên bản của câu hỏi | Sửa một câu sẽ đổi ở mọi đề chưa làm, chưa hoàn tác được |
| Vừa | Báo cho học sinh khi có bài mới hoặc sắp tới hạn | Hiện phải tự vào trang mới biết |
| Thấp | `GET /assignments` tối đa 200 bài, chưa phân trang | Dùng lâu sẽ không thấy bài cũ |
