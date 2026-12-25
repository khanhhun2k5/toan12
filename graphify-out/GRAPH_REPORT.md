# Graph Report - toan12  (2026-12-25)

## Corpus Check
- 180 files · ~135,404 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1732 nodes · 6117 edges · 85 communities (79 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Question rendering
- Exam builder
- Session controls
- Tutor dashboard and salary
- Calendar and cards
- Rich text editing
- Exam administration
- Worker middleware
- Login and rate limits
- Homework list
- Statistics services
- Page layout and students
- Attempt services
- TypeScript settings
- Shared UI and printing
- Icon library
- App shell and login layout
- Exam structure
- Learning charts
- Student detail pages
- Routing and common pages
- Database schema
- Frontend tooling
- Salary and fee reports
- Quick assignment
- Learning dashboard
- Question editing dialogs
- Student home
- React hooks and payment QR
- Exam types
- LaTeX parsing
- Rich text conversion
- Exam runner
- Rewards and insights
- Question import
- API client
- AI question generation
- Question validation
- Result review
- Monthly report
- Student rewards
- Demo and exam files
- AI tests
- Frontend libraries
- Presentation and form inputs
- Attempt API
- Learning analytics
- Exam safeguards
- Backend dependencies
- D1 test doubles
- SQLite types
- Interface specification
- Answer grading
- YAML conversion
- System design
- Formula dialog
- Version two tests
- Interface concepts
- Tutor routes
- Analytics tests
- API and platform concepts
- Workspace dependencies
- Version two design
- Shared package
- API tests
- README and API guide
- Deployment and limits
- Workspace scripts
- Money and dates
- Exam seeding script
- Test client
- Worker deployment
- Local backend
- Installation guide
- Project structure
- Sphere exam
- Session sheets migration
- Frontend scripts
- Calendar event handlers
- Exam sections
- Progress API
- Answer explanations
- Exam blueprint

## God Nodes (most connected - your core abstractions)
1. `cx()` - 119 edges
2. `Button()` - 82 edges
3. `Card()` - 60 edges
4. `react` - 57 edges
5. `Builder()` - 54 edges
6. `Async()` - 50 edges
7. `useToast()` - 46 edges
8. `EmptyState()` - 44 edges
9. `FormErrors()` - 43 edges
10. `@tanstack/react-query` - 42 edges

## Surprising Connections (you probably didn't know these)
- `Đáp án Word mã 101` --semantically_similar_to--> `Lời giải PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/dap_an_65506ce8.md → exams/phuong-trinh-mat-cau_out/dap_an.pdf
- `Đề Word mã 101` --semantically_similar_to--> `Đề PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/de_101_23cf30a6.md → exams/phuong-trinh-mat-cau_out/de_101.pdf
- `5. Kiến trúc` --references--> `validateQuestion()`  [INFERRED]
  docs/THIET-KE-V2.md → shared/src/validate.ts
- `Khoá đăng nhập khi sai nhiều lần` --references--> `assertIpAllowed()`  [INFERRED]
  docs/API.md → backend/src/lib/ipLimit.ts
- `Băm mật khẩu PBKDF2 và giới hạn CPU` --references--> `hashPassword()`  [INFERRED]
  docs/KIEN-TRUC.md → backend/src/lib/password.ts

## Import Cycles
- None detected.

## Communities (85 total, 6 thin omitted)

### Community 0 - "Question rendering"
Cohesion: 0.06
Nodes (61): SnapItem, PickedQuestion, Backspace, Check, Circle, ImageSquare, Warning, clean() (+53 more)

### Community 1 - "Exam builder"
Cohesion: 0.08
Nodes (52): DotsSixVertical, FileArrowUp, FilePlus, Files, PaperPlaneTilt, PencilSimple, Presentation, Printer (+44 more)

### Community 2 - "Session controls"
Cohesion: 0.12
Nodes (45): DatePicker(), close(), focusDay(), onGridKey(), openIt(), pick(), place(), TimeSelect() (+37 more)

### Community 3 - "Tutor dashboard and salary"
Cohesion: 0.08
Nodes (42): Cell, million(), oldDebt(), PayMark(), PaymentGrid(), cell(), PaymentLegend(), payState() (+34 more)

### Community 4 - "Calendar and cards"
Cohesion: 0.11
Nodes (37): commit(), pad(), parse(), range(), show(), CalendarBlank, Stars(), Dot() (+29 more)

### Community 5 - "Rich text editing"
Cohesion: 0.10
Nodes (36): TextB, TextItalic, TextUnderline, chipData, chipHtml(), ChipNode, ensureCaretSpots(), fromDom() (+28 more)

### Community 6 - "Exam administration"
Cohesion: 0.09
Nodes (27): nowIso(), badRequest(), parsePaging(), readJson(), str(), validation(), newId(), parseRequest() (+19 more)

### Community 7 - "Worker middleware"
Cohesion: 0.13
Nodes (25): app, AppEnv, AuthUser, Bindings, forbidden(), unauthenticated(), readSession(), assertCanViewStudent() (+17 more)

### Community 8 - "Login and rate limits"
Cohesion: 0.12
Nodes (29): rateLimited(), safeEqual(), assertAllowed(), assertIpAllowed(), assertUserAllowed(), clientIp(), IP_WINDOW_MS, ipKey() (+21 more)

### Community 9 - "Homework list"
Cohesion: 0.13
Nodes (29): STATUS_ICON, STATUS_TONE, StatusChip(), StatusIcon(), ListChecks, PauseCircle, AssignmentFilters(), AssignmentRow() (+21 more)

### Community 10 - "Statistics services"
Cohesion: 0.14
Nodes (26): chunk(), groupBy(), multiInsert(), rows(), rowToParent(), rowToStudent(), rowToUser(), strOrNull() (+18 more)

### Community 11 - "Page layout and students"
Cohesion: 0.14
Nodes (27): 3. Bố cục, ArrowsClockwise, CaretLeft, SidebarCollapse, SidebarExpand, Fit(), NUM, NumberItem (+19 more)

### Community 12 - "Attempt services"
Cohesion: 0.15
Nodes (28): num(), parseJson(), Row, conflict(), notFound(), assignmentRoutes, parseDue(), STATUSES (+20 more)

### Community 13 - "TypeScript settings"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 14 - "Shared UI and printing"
Cohesion: 0.11
Nodes (23): AnswerKey(), ExamSheet(), optionCols(), PrintQuestion(), Props, SECTIONS, SheetQuestion, Info (+15 more)

### Community 15 - "Icon library"
Cohesion: 0.08
Nodes (27): ArrowSquareOut, Bars, CalendarStats, CaretUp, Coin, Dice, Folder, FunctionIcon (+19 more)

### Community 16 - "App shell and login layout"
Cohesion: 0.13
Nodes (25): AppShell(), link(), top(), warm(), GroupLinks(), groupOn(), NavItem, TopGroup() (+17 more)

### Community 17 - "Exam structure"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 18 - "Learning charts"
Cohesion: 0.12
Nodes (24): ChartBox(), ChartTable, EmptyChart(), FILL, ratioColor(), scoreColor(), STROKE, Tip (+16 more)

### Community 19 - "Student detail pages"
Cohesion: 0.16
Nodes (21): CalendarCheck, ClipboardText, Heart, MonthPicker(), PhoneMonth(), STICKERS, MonthFilter(), PhoneMonthFilter() (+13 more)

### Community 20 - "Routing and common pages"
Cohesion: 0.12
Nodes (22): Key, Lock, Route, homeFor(), RequireRole(), useAuth(), ParentApp, router (+14 more)

### Community 21 - "Database schema"
Cohesion: 0.12
Nodes (25): assignments, attempts, exam_questions, exams, idx_ps_student, idx_q_list, idx_q_topic, idx_users_role (+17 more)

### Community 22 - "Frontend tooling"
Cohesion: 0.10
Nodes (24): dompurify@^3.3.0, motion@^12.0.0, devDependencies, tailwindcss@^4.1.0, @tailwindcss/vite@^4.1.0, @types/canvas-confetti@^1.9.0, @types/react@^19.2.0, @types/react-dom@^19.2.0 (+16 more)

### Community 23 - "Salary and fee reports"
Cohesion: 0.16
Nodes (20): salaryRoutes, settingsBody(), settingsRoutes, buildFeeReport(), buildSalaryMonth(), getFee(), getPaymentInfo(), getPaymentQr() (+12 more)

### Community 24 - "Quick assignment"
Cohesion: 0.21
Nodes (20): MagicWand, assignedText(), AssignFields(), AssignOptions, CheckRow(), defaultAssignOptions(), dueError(), DueField() (+12 more)

### Community 25 - "Learning dashboard"
Cohesion: 0.15
Nodes (20): Sparkline(), CaretRight, House, Minus, Delta(), SectionTitle(), Board(), FocusCard() (+12 more)

### Community 26 - "Question editing dialogs"
Cohesion: 0.14
Nodes (11): ConfirmDialog(), Dialog(), QuestionEditDialog(), QuestionForm(), pane(), readMode(), useQuestionForm(), SourceDialog() (+3 more)

### Community 27 - "Student home"
Cohesion: 0.18
Nodes (21): ChartLineUp, PlayCircle, BadgeGrid(), PraiseList(), IconTile(), Stat(), LearningDashboard(), LearningFilters() (+13 more)

### Community 28 - "React hooks and payment QR"
Cohesion: 0.15
Nodes (15): QrCode, readQr(), ApiError, AuthCtx, AuthProvider(), Ctx, ME_KEY, resetSessionCache() (+7 more)

### Community 29 - "Exam types"
Cohesion: 0.10
Nodes (22): ClassRow, ApiError, CHOICES, Exam, ExamQuestionRef, ExamSummary, FeeReportAssignment, FeeReportSession (+14 more)

### Community 30 - "LaTeX parsing"
Cohesion: 0.15
Nodes (20): 4. Component chính (thư mục `src/components`), collectTikz(), findClose(), findCommand(), mergeText(), normalizeTikz(), ParseDefaults, ParseError (+12 more)

### Community 31 - "Rich text conversion"
Cohesion: 0.15
Nodes (20): TIKZ_RE, environmentEnd(), ESCAPES, escapeText(), isBlock(), MARK_COMMANDS, Marks, markText() (+12 more)

### Community 32 - "Exam runner"
Cohesion: 0.16
Nodes (17): ArrowsOut, CloudArrowUp, WarningCircle, useNow(), Draft, DRAFT_KEY(), readDraft(), Runner() (+9 more)

### Community 33 - "Rewards and insights"
Cohesion: 0.14
Nodes (18): Bird, Books, CheckSquare, Crown, Fire, Flag, Medal, RocketLaunch (+10 more)

### Community 34 - "Question import"
Cohesion: 0.13
Nodes (13): XCircle, NumberStrip(), EXAMPLE, ImportPage(), renderAll(), Mode, Pane, QuestionEditDialog (+5 more)

### Community 35 - "API client"
Cohesion: 0.12
Nodes (19): AiGenerateInput, AutoSheetInput, CreateUserInput, DEFAULT_ERROR, del(), get(), Method, Opts (+11 more)

### Community 36 - "AI question generation"
Cohesion: 0.17
Nodes (14): HttpError, aiRoutes, assertNotPaused(), timeUp(), buildPrompt(), call(), DEFAULT_MODEL, extractText() (+6 more)

### Community 37 - "Question validation"
Cohesion: 0.18
Nodes (14): Câu hỏi — `/api/questions` (chỉ gia sư), Props, isValidShortAnswer(), normalizeShort(), ParsedQuestion, isDate(), matchesSearch(), searchNormalize() (+6 more)

### Community 38 - "Result review"
Cohesion: 0.18
Nodes (16): ResultBadge(), AppWindow, ArrowsIn, Clock, MinusCircle, ShieldCheck, ShieldWarning, BadgeIcon() (+8 more)

### Community 39 - "Monthly report"
Cohesion: 0.18
Nodes (15): ArrowDown, ArrowUp, mean(), MonthReport(), Panel(), Scores(), Tile(), fmtPct() (+7 more)

### Community 40 - "Student rewards"
Cohesion: 0.19
Nodes (15): factFromGrading(), loadFacts(), loadPraises(), loadProgress(), rowToPraise(), toProgress(), BadgeDef, BADGES (+7 more)

### Community 41 - "Demo and exam files"
Cohesion: 0.12
Nodes (8): backend, done, questions(), root, seed(), store, dir, files

### Community 42 - "AI tests"
Cohesion: 0.14
Nodes (8): good, reqBase, collectKeys(), migrationFiles, Res, SETUP_TOKEN, ids, login

### Community 43 - "Frontend libraries"
Cohesion: 0.12
Nodes (16): dependencies, canvas-confetti@^1.9.3, @fontsource/be-vietnam-pro@^5.2.0, mathlive@^0.111.4, modern-screenshot@^4.7.0, react@^19.2.0, react-dom@^19.2.0, react-router@^7.9.0 (+8 more)

### Community 44 - "Presentation and form inputs"
Cohesion: 0.22
Nodes (12): ArrowLeft, ArrowRight, CornersOut, Eye, EyeSlash, Lightbulb, Pause, Play (+4 more)

### Community 45 - "Attempt API"
Cohesion: 0.13
Nodes (16): Buổi học — `/api/sessions`, Giao bài — `/api/assignments`, Hợp đồng API (v1), Làm bài — `/api/attempts`, Lương / học phí — `/api/salary`, Người dùng — `/api/users` (chỉ gia sư), Quy ước chung, v2 (2026-11-27) (+8 more)

### Community 46 - "Learning analytics"
Cohesion: 0.16
Nodes (14): AssignInput, Alert, clamp(), DayCell, GapRow, LearningAttempt, LearningSlice, mean() (+6 more)

### Community 47 - "Exam safeguards"
Cohesion: 0.21
Nodes (13): clearGuard(), GuardWarning, isEditable(), isLeave(), KEY(), load(), newEventId(), persist() (+5 more)

### Community 48 - "Backend dependencies"
Cohesion: 0.16
Nodes (14): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, @toan12/shared, name (+6 more)

### Community 49 - "D1 test doubles"
Cohesion: 0.19
Nodes (6): FakeStatement, isRead(), Meta, meta(), norm(), Result

### Community 50 - "SQLite types"
Cohesion: 0.13
Nodes (5): ImportMeta, node:sqlite, DatabaseSync, RunResult, StatementSync

### Community 51 - "Interface specification"
Cohesion: 0.13
Nodes (14): 1. Nền tảng, 2. Màu, chữ, hình khối, 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6. Trang, 6b. Quy tắc trải nghiệm bắt buộc, 7. Hiệu năng, Chung, Dashboard kết quả học tập (`features/learning/LearningDashboard.tsx`) (+6 more)

### Community 52 - "Answer grading"
Cohesion: 0.20
Nodes (14): DEFAULT_POINTS, emptyAnswer(), gradeExam(), GradeItem, gradeQuestion(), GradeSummary, round2(), sanitizeAnswer() (+6 more)

### Community 53 - "YAML conversion"
Cohesion: 0.21
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 54 - "System design"
Cohesion: 0.14
Nodes (13): 1. Phạm vi, 2. Phi chức năng, 3. Kiến trúc, 4. Quyết định quan trọng (ADR), 5. Bảo mật, 6. Rủi ro & mở rộng, 7. Skill đã dùng, ADR-1: Cloudflare Workers + D1 thay vì Supabase / Firebase (+5 more)

### Community 55 - "Formula dialog"
Cohesion: 0.21
Nodes (12): katex@^0.19.1, FormulaDialog(), FormulaValue, Inner(), insert(), loadMathLive(), PALETTE, paletteHtml (+4 more)

### Community 56 - "Version two tests"
Cohesion: 0.18
Nodes (5): FakeD1, createEnv(), ids, month, today

### Community 57 - "Interface concepts"
Cohesion: 0.19
Nodes (12): Gợi ý câu hỏi, Tạm dừng và tiếp tục, Cấu trúc dự án, questionPicker, Trình soạn trực quan, TikZJax, Dashboard kết quả học tập, Ra đề nhanh (+4 more)

### Community 58 - "Tutor routes"
Cohesion: 0.27
Nodes (12): Wallet, ExamBuilder, FeeReport, ImportPage, NAV, Present, PrintExam, QuestionEditor (+4 more)

### Community 59 - "Analytics tests"
Cohesion: 0.18
Nodes (8): monthLearning(), monthOf(), pick(), sliceLearning(), pick(), studyCalendar(), vnDay(), data

### Community 60 - "API and platform concepts"
Cohesion: 0.23
Nodes (12): Hono và D1, Giám sát làm bài, Hợp đồng API, In đề sau khi giao, Khoá đăng nhập khi sai nhiều lần, Lịch dạy cố định, Snapshot đề, Thiết kế hệ thống (+4 more)

### Community 61 - "Workspace dependencies"
Cohesion: 0.20
Nodes (10): devDependencies, typescript@~5.9.3, vitest@^4.0.0, name, private, type, version, workspaces (+2 more)

### Community 62 - "Version two design"
Cohesion: 0.18
Nodes (10): 1. Phạm vi, 2. Phi chức năng (giả định), 3. Dữ liệu (migration 0004), 4. API mới, 5. Kiến trúc, 6. Quyết định (ADR ngắn), 7. Rủi ro, 8. Lộ trình (+2 more)

### Community 63 - "Shared package"
Cohesion: 0.18
Nodes (10): exports, main, name, private, scripts, test, typecheck, type (+2 more)

### Community 64 - "API tests"
Cohesion: 0.22
Nodes (5): ids, mcqInput, month, shortInput, tfInput

### Community 65 - "README and API guide"
Cohesion: 0.22
Nodes (7): Bắt đầu nhanh, Hình ảnh, Kiến trúc, Mã nguồn mở đã dùng, Tài liệu, Tính năng, Đưa lên mạng

### Community 66 - "Deployment and limits"
Cohesion: 0.22
Nodes (8): Bản dùng thử với dữ liệu mẫu, Triển khai Cloudflare, Băm mật khẩu PBKDF2 và giới hạn CPU, Giới hạn của kiến trúc và hướng tối ưu, Giới hạn và cách xử lý với cùng công cụ, Hạn mức gói miễn phí, Khi nào mới cần đổi công cụ, Sao lưu D1 sang R2

### Community 67 - "Workspace scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:migrate:local, demo, deploy, dev:api, dev:web, test (+1 more)

### Community 68 - "Money and dates"
Cohesion: 0.25
Nodes (4): DEFAULT_FEE_PER_SESSION, lastMonths(), vnDate(), vnMonth()

### Community 69 - "Exam seeding script"
Cohesion: 0.25
Nodes (5): args, base, { exam, questions }, input, username

### Community 71 - "Worker deployment"
Cohesion: 0.33
Nodes (6): scripts, db:migrate:local, deploy, dev, test, typecheck

### Community 72 - "Local backend"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 73 - "Installation guide"
Cohesion: 0.33
Nodes (5): Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn), Chạy trên máy, Cài đặt và triển khai, Đưa lên Cloudflare (miễn phí), Đề soạn sẵn (`exams/`)

### Community 74 - "Project structure"
Cohesion: 0.33
Nodes (5): 1. Vấn đề của cấu trúc hiện tại, 2. Cây đề xuất, 3. Thứ tự nên làm, 4. Chỗ khác nên sửa, Cấu trúc dự án: hiện tại và đề xuất

### Community 75 - "Sphere exam"
Cohesion: 0.47
Nodes (6): Bài tập mặt cầu 30 câu, Lời giải PDF mã 101, Đề PDF mã 101, Đáp án Word mã 101, Đề Word mã 101, Ma trận mặt cầu 22 câu

### Community 77 - "Frontend scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

### Community 78 - "Calendar event handlers"
Cohesion: 0.50
Nodes (3): change(), flush(), text()

### Community 79 - "Exam sections"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

### Community 80 - "Progress API"
Cohesion: 0.67
Nodes (3): Khích lệ — `/api/praises`, `/api/progress`, ParentChild, Progress

## Knowledge Gaps
- **2 isolated node(s):** `Phiếu học tập`, `Bài tập mặt cầu 30 câu`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 492 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cx()` connect `Calendar and cards` to `Question rendering`, `Exam builder`, `Session controls`, `Tutor dashboard and salary`, `Rich text editing`, `Homework list`, `Page layout and students`, `Shared UI and printing`, `App shell and login layout`, `Learning charts`, `Student detail pages`, `Quick assignment`, `Learning dashboard`, `Question editing dialogs`, `Student home`, `React hooks and payment QR`, `Exam runner`, `Rewards and insights`, `Question import`, `Result review`, `Monthly report`, `Presentation and form inputs`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `Phiếu học tập`, `Bài tập mặt cầu 30 câu` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Question rendering` be split into smaller, more focused modules?**
  _Cohesion score 0.055135135135135134 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Workspace dependencies` to `Calendar and cards`, `Login and rate limits`, `Rich text conversion`, `Question validation`, `Demo and exam files`, `AI tests`, `Version two tests`, `Analytics tests`, `API tests`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `Exam builder` be split into smaller, more focused modules?**
  _Cohesion score 0.08370221327967807 - nodes in this community are weakly interconnected._
- **Why does `Đặc tả giao diện (frontend)` connect `Interface specification` to `Page layout and students`, `LaTeX parsing`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `Session controls` be split into smaller, more focused modules?**
  _Cohesion score 0.11654135338345864 - nodes in this community are weakly interconnected._