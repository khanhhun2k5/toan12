# Hợp đồng API (v1)

Mọi endpoint nằm dưới `/api`, nhận và trả JSON (UTF-8). Kiểu dữ liệu tham chiếu ở
`shared/src/types.ts` — **đó là nguồn sự thật**, file này mô tả hành vi.

## Quy ước chung

- Xác thực: cookie `sid` (JWT HS256, HttpOnly, Secure, SameSite=Lax, hạn 30 ngày).
  Payload: `{ sub: userId, role, tv: tokenVersion, exp }`. Mỗi request kiểm tra `active=1` và `tv` khớp DB.
- Lỗi: HTTP 4xx/5xx với body `ApiError = { error: string, code?: string }`. `error` là câu tiếng Việt hiển thị được.
  - 400 `VALIDATION` (kèm `errors: string[]`), 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`,
    409 `CONFLICT`, 429 `RATE_LIMITED`.
- Chống CSRF: request ghi (POST/PUT/PATCH/DELETE) phải có header `X-Requested-With: fetch`
  (frontend luôn gửi). Thiếu → 403.
- ID: chuỗi ngẫu nhiên 16 ký tự (base36/nanoid-like) từ `crypto.getRandomValues`.
- Thời gian: ISO-8601 UTC. Ngày học `YYYY-MM-DD`, tháng `YYYY-MM` theo giờ Việt Nam (UTC+7).
- Phân trang: `?page=1&pageSize=20` (pageSize ≤ 100) → `Paged<T>`.
- Header `Cache-Control: no-store` cho mọi `/api/*`.

Quyền xem dữ liệu một học sinh (`canViewStudent`): gia sư; chính học sinh đó; phụ huynh có liên kết trong `parent_student`.

## Xác thực — `/api/auth`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| POST | `/auth/setup` | công khai, chỉ khi CHƯA có gia sư | `{ token, username, password, displayName }` → `{ user: User }`. `token` phải bằng biến môi trường `SETUP_TOKEN`. Đặt cookie. |
| GET | `/auth/setup-status` | công khai | → `{ needsSetup: boolean }` |
| POST | `/auth/login` | công khai | `{ username, password }` → `{ user: User }`. Sai 5 lần → khoá 15 phút (429). |
| POST | `/auth/logout` | đã đăng nhập | → `{ ok: true }`, xoá cookie |
| GET | `/auth/me` | đã đăng nhập | → `{ user: User }` |
| PUT | `/auth/password` | đã đăng nhập | `{ oldPassword, newPassword }` (≥ 6 ký tự) → `{ ok: true }`, tăng token_version, cấp cookie mới |

Mật khẩu: PBKDF2-SHA256, 100 000 vòng (giới hạn tối đa của Workers), salt 16 byte.

## Người dùng — `/api/users` (chỉ gia sư)

| Method | Path | Body → Response |
|---|---|---|
| GET | `/users?role=student\|parent` | → `{ students: StudentInfo[] }` hoặc `{ parents: ParentInfo[] }`; không có role → `{ students, parents }` |
| POST | `/users` | `{ role: 'student'\|'parent', username, password, displayName, school?, note?, phone?, childIds?: string[] }` → `{ user: StudentInfo\|ParentInfo }`. Username: 3–32 ký tự `[a-z0-9._-]`. Trùng → 409. |
| PATCH | `/users/:id` | `{ displayName?, active?, school?, note?, phone?, childIds? }` → `{ user }` (vô hiệu hoá → tăng token_version) |
| POST | `/users/:id/reset-password` | `{ password }` → `{ ok: true }` |
| GET | `/users/:id/usage` | → `{ usage: { assignments, submitted, sessions, praises } }`: số dữ liệu sẽ mất nếu xoá |
| DELETE | `/users/:id` | → `{ ok: true }`. Xoá hẳn học sinh hoặc phụ huynh; gia sư → 403 |

Xoá học sinh thì xoá theo bài giao, bài làm, buổi học, học phí, lời khen (`ON DELETE CASCADE`). Xoá phụ huynh chỉ mất tài khoản và liên kết với con. Ngừng học mà muốn giữ lịch sử: dùng `active=false`.

## Câu hỏi — `/api/questions` (chỉ gia sư)

| Method | Path | Body → Response |
|---|---|---|
| GET | `/questions?q=&type=&topic=&level=&page=&pageSize=` | → `Paged<Question>`. `q` tìm toàn văn FTS5 không dấu (dùng `toFtsQuery`), xếp theo `bm25`; không `q` → mới sửa trước. |
| GET | `/questions/topics` | → `{ topics: { topic: string, count: number }[] }` |
| GET | `/questions/:id` | → `{ question: Question }` |
| POST | `/questions` | `QuestionInput` → `{ question }` (kiểm tra bằng `validateQuestion`) |
| POST | `/questions/bulk` | `{ questions: QuestionInput[] }` (≤ 100) → `{ created: Question[] }` — dùng sau khi nhập ex_test |
| PUT | `/questions/:id` | `QuestionInput` → `{ question }` |
| DELETE | `/questions/:id` | → `{ ok: true }` (xoá mềm) |

Cột `plain` = `searchNormalize(toPlainText(content) + options + solution + topic + tags)`.

## Đề — `/api/exams` (chỉ gia sư)

| Method | Path | Body → Response |
|---|---|---|
| GET | `/exams?q=` | → `{ exams: ExamSummary[] }` |
| GET | `/exams/:id` | → `{ exam: Exam }` |
| POST | `/exams` | `ExamInput` → `{ exam: Exam }` (mọi questionId phải tồn tại, chưa xoá) |
| PUT | `/exams/:id` | `ExamInput` → `{ exam }` (không ảnh hưởng bài đã làm nhờ snapshot) |
| DELETE | `/exams/:id` | → `{ ok: true }` (xoá mềm) |

## Giao bài — `/api/assignments`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| POST | `/assignments` | gia sư | `{ examId, studentIds: string[], kind, dueAt: string\|null, note?, oralReview?, allowPause? }` (`allowPause` mặc định `true`) → `{ assignments: Assignment[] }` |
| GET | `/assignments?studentId=&examId=&status=&kind=` | gia sư (mọi HS), PH/HS (chỉ HS được xem; HS bỏ qua studentId) | → `{ assignments: Assignment[] }` mới nhất trước, tối đa 1000 |
| PATCH | `/assignments/:id` | gia sư | `{ dueAt?, allowPause? }` → `{ assignment }`. Gia hạn / đổi quyền tạm dừng. Đã nộp → 409. |
| GET | `/assignments/:id/print` | gia sư, PH của học sinh (học sinh → 403) | → `PrintableAssignment`. PH chỉ nhận `answer`/`solution` khi con đã nộp. `workLines` là số dòng chừa chỗ làm bài, tính từ độ dài lời giải hoặc mức độ (`shared/src/workspace.ts`). Đã bắt đầu làm thì in theo snapshot. |
| DELETE | `/assignments/:id` | gia sư | → `{ ok: true }` (xoá mềm) |
| POST | `/assignments/:id/start` | học sinh sở hữu | → `AttemptStart`. Lần đầu tạo attempt + snapshot; lần sau trả lại bài làm dở. Đã nộp → 409 kèm `attemptId`. |

Trạng thái tính khi đọc: chưa có attempt → `pending`/`overdue` (theo due_at so với hiện tại);
có attempt chưa nộp → `in_progress` (hoặc `overdue` nếu quá hạn); đã nộp → `submitted`/`late`.

## Làm bài — `/api/attempts`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| PUT | `/attempts/:id/answers` | HS sở hữu, chưa nộp | `{ answers: Record<questionId, StudentAnswer> }` → `{ ok: true, savedAt }` (tự lưu nháp; mỗi đáp án qua `sanitizeAnswer`) |
| POST | `/attempts/:id/pause` | HS sở hữu, bài cho phép | `{ answers }` → `AttemptStart` với `questions: []`. Lưu câu trả lời và dừng đồng hồ cùng lúc. Gia sư tắt → 403; hết giờ → 409 `TIME_UP`. |
| POST | `/attempts/:id/resume` | HS sở hữu | → `AttemptStart` đầy đủ. Thời gian nghỉ cộng vào `pausedMs`, không tính vào giờ làm và `durationSec`. Gọi lặp an toàn. |
| POST | `/attempts/:id/submit` | HS sở hữu, chưa nộp | `{ answers }` → `AttemptResult`. Chấm bằng `gradeExam` trên snapshot. Tính `newBadges`/`xpGained` bằng `computeRewards` trước/sau. |
| GET | `/attempts/:id` | canViewStudent | → `AttemptResult` (chỉ khi đã nộp; chưa nộp → 409) |
| POST | `/attempts/:id/events` | HS sở hữu, chưa nộp | `{ events: IntegrityEventInput[] }` (≤ 50/lần) → `{ ok: true, accepted: string[] }`. Giám sát làm bài: `hidden` (rời tab), `blur` (chuyển cửa sổ ≥ 2 s), `fullscreen_exit`, `copy`. Upsert theo `id` client (gửi lại an toàn; `awayMs` đã biết không bị ghi đè bằng `null`); tối đa 300 sự kiện/bài; sự kiện hỏng bị bỏ qua; thời điểm ngoài khoảng làm bài thay bằng giờ máy chủ. |

Khi đang tạm dừng: `PUT answers` và `submit` → 409 code `PAUSED`, `start` không trả nội dung đề. Hạn nộp (`dueAt`) vẫn chạy bình thường.

Gia sư gọi `GET /attempts/:id` nhận thêm `integrity: { events, leaveCount, awaySec }`; HS/PH không nhận trường này.
`Assignment.integrityCount` = số sự kiện giám sát của bài làm (0 nếu chưa làm).

Có giới hạn thời gian: nộp muộn hơn `started_at + duration + 2 phút` vẫn chấm nhưng đánh dấu theo `due_at` như thường (không chặn — gia sư xem `durationSec`).

## Buổi học — `/api/sessions`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| GET | `/sessions?studentId=&month=YYYY-MM` | gia sư; PH/HS (chỉ HS được xem) | → `{ sessions: Session[] }` mới nhất trước |
| POST | `/sessions` | gia sư | `SessionInput` → `{ session }`; `fee` = settings.fee_per_session nếu `done`, 0 nếu `cancelled` |
| PUT | `/sessions/:id` | gia sư | `SessionInput` → `{ session }` (đổi status cập nhật fee theo quy tắc trên, giữ fee cũ nếu vẫn `done`) |
| DELETE | `/sessions/:id` | gia sư | → `{ ok: true }` |

## Lương / học phí — `/api/salary`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| GET | `/salary?month=YYYY-MM` | gia sư | → `SalaryMonth` (mọi HS có buổi trong tháng) |
| GET | `/salary/student/:id?month=` | canViewStudent | → `SalaryMonth` chỉ 1 dòng của HS đó |
| GET | `/salary/history?months=12` | gia sư | → `{ months: { month, sessions, amount, paidAmount }[] }` |
| PUT | `/salary/payments` | gia sư | `{ studentId, month, paid: boolean }` → `SalaryMonth` của tháng đó |
| GET/PUT | `/settings` | gia sư | `{ feePerSession: number }` |

## Khích lệ — `/api/praises`, `/api/progress`

| Method | Path | Ai | Body → Response |
|---|---|---|---|
| POST | `/praises` | gia sư | `{ studentId, message (≤ 300), sticker: 'star'\|'rocket'\|'medal'\|'heart'\|'fire' }` → `{ praise }` |
| GET | `/progress/:studentId` | canViewStudent | → `Progress` (XP, cấp, chuỗi, thành tựu, `best` là số đo tốt nhất từng nhóm, 20 lời khen gần nhất) |

## Thống kê — `/api/stats`

| Method | Path | Ai | Response |
|---|---|---|---|
| GET | `/stats/student/:id?months=24` | canViewStudent | `LearningData` (`shared/src/analytics.ts`): bài, kết quả theo dạng câu / chủ đề / mức độ, BTVN, buổi học |
| GET | `/stats/overview` | gia sư | `TutorOverview` (có tháng trước để so sánh và `classRows`: mỗi học sinh một dòng) |
| GET | `/parent/children` | phụ huynh | `{ children: (StudentInfo & { progress: Progress, lastScore10: number\|null, pendingHomework: number })[] }` |


## v2 (2026-11-27)

| Method | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- |
| GET | `/questions?subtopic=&usage=used\|unused&notDoneBy=<hsId>` | gia sư | Lọc theo dạng bài (`~` = chưa phân dạng), đã/chưa dùng trong đề chưa xoá, câu học sinh chưa được giao. Mỗi câu có `usedIn: {examId,title}[]` |
| GET | `/questions/topics` | gia sư | `{ topics: { topic, count, subtopics: {subtopic,count}[] }[] }` |
| GET | `/ai/status` | gia sư | `{ configured, model, used, limit }` |
| POST | `/ai/generate` | gia sư | `{ topic, subtopic, level, counts{mcq,tf,short} (1-20 câu), notes }` → `{ questions: QuestionInput[], dropped }`. Không lưu. 503 chưa cấu hình, 429 hết lượt |
| POST | `/exams/suggest` | gia sư | `{ topic, subtopic?, level?, counts, studentIds, exclude? }` → `{ questions, shortage, reusedIds }`. Chỉ gợi ý câu, KHÔNG tạo đề. |
| POST | `/exams/auto` | gia sư | `{ title, topic, subtopic?, level?, studentId?, durationMin?, counts }` → `{ exam, shortage, reused }` |
| GET | `/questions?examId=<id>` | gia sư | Câu của một đề, theo thứ tự trong đề, mỗi câu có `position`. Kết hợp được với các bộ lọc khác |
| GET | `/sessions/:id` | canViewStudent | Một buổi học, có `sheets: { examId, title, assignment: { id, dueAt, status, score10, attemptId } \| null }[]` |
| POST | `/sessions/:id/sheets` | gia sư | `{ examIds: string[] }` (1-50, trùng thì bỏ qua) → `{ session }`. Phiếu không phân loại |
| DELETE | `/sessions/:id/sheets/:examId` | gia sư | Gỡ phiếu, đề vẫn còn → `{ session }` |
| GET | `/salary/history?months=` | gia sư | `{ months, students }`; `students[].months[]` là số buổi, tiền, đã thu hay chưa của từng tháng |
| GET/PUT | `/settings/payment-qr` | gia sư | `{ image: dataURL \| null }`, PNG, JPEG hoặc WebP, tối đa 700.000 ký tự |
| GET | `/salary/report?studentId&month` | gia sư | `FeeReport`: buổi, phiếu + kết quả, bài trong tháng, tổng tiền, điểm TB, thông tin chuyển khoản, `paymentQr` |
| GET/PUT | `/settings` | gia sư | thêm `paymentInfo` (≤ 500 ký tự); PUT chỉ đổi trường có trong body; `teachingDays: { day: 1-7 (1 = Thứ hai), time: 'HH:MM' \| null }[]` là lịch dạy cố định, mặc định Thứ hai và Thứ năm |

Đăng nhập: khoá 15 phút sau 5 lần sai theo cặp (tên đăng nhập, IP); mỗi IP tối đa 30 lần sai / 15 phút trên mọi tài khoản (cả `/auth/setup`).
