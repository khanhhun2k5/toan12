# Graph Report - toan12  (2026-12-26)

## Corpus Check
- 134 files · ~200,824 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2075 nodes · 7459 edges · 100 communities (94 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Learning analytics
- Lists and parent pages
- Session calendar
- Tutor dashboard and charts
- Backend app and routes
- Salary and fee reports
- Exam runner and results
- Exam and question building
- Icon library
- Question editing dialogs
- Answer grading
- Dialogs and notifications
- Login security and rate limits
- Date and time pickers
- Form controls and payment QR
- Attempt services
- TypeScript settings
- Database schema
- Tutor routes and title bar search
- Fees and money
- LaTeX parsing
- Exam structure
- Generator core
- Printed exam sheet and fonts
- Data and probability generator
- Rich text caret handling
- Achievement celebration
- AI exam prompts
- Geometry generator
- Exam administration
- Frontend dev packages
- Rewards and levels
- Shared types
- App shell and login layout
- Quick exam page
- Question display and form
- LaTeX import and tabs
- Print fonts
- Frontend API client
- Backend dependencies
- Font build script and licences
- Frontend libraries
- Rich text conversion
- Deployment and limits
- Question form model
- Exam safeguards
- Assignment fields
- AI question generation
- Maths rendering
- Interface and API concepts
- Student and parent apps
- Student sessions and hooks
- D1 test doubles
- SQLite types
- Exam presentation
- Shared package
- Extension topic generator
- User queries
- API reference
- Question edit dialog
- System design
- Interface specification
- Formula dialog
- Routing and login state
- Short answer inputs
- YAML conversion
- Version two tests
- Workspace dependencies
- English README
- Demo and exam files
- Algebra generator
- Generator maths helpers
- Calculus generator
- Reward facts
- Project structure document
- Version two design
- Rich text editor nodes
- Vietnamese README
- AI tests
- API tests
- MathML polishing for print
- Status badges
- Workspace scripts
- Version three tests
- Exam seeding script
- Test client
- Prompt document
- Local backend
- Installation guide
- Sphere exam
- Oral reviews
- V2 test helpers
- Assignment and attempt API
- Frontend scripts
- Sessions page
- Exam sections
- Answer explanations
- Exam blueprint

## God Nodes (most connected - your core abstractions)
1. `t()` - 275 edges
2. `cx()` - 125 edges
3. `Button()` - 88 edges
4. `react` - 63 edges
5. `Card()` - 62 edges
6. `Builder()` - 54 edges
7. `Async()` - 50 edges
8. `QuickAssign()` - 49 edges
9. `useToast()` - 48 edges
10. `FormErrors()` - 45 edges

## Surprising Connections (you probably didn't know these)
- `Đáp án Word mã 101` --semantically_similar_to--> `Lời giải PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/dap_an_65506ce8.md → exams/phuong-trinh-mat-cau_out/dap_an.pdf
- `Đề Word mã 101` --semantically_similar_to--> `Đề PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/de_101_23cf30a6.md → exams/phuong-trinh-mat-cau_out/de_101.pdf
- `Băm mật khẩu PBKDF2 và giới hạn CPU` --references--> `hashPassword()`  [INFERRED]
  docs/KIEN-TRUC.md → backend/src/lib/password.ts
- `5. Kiến trúc` --references--> `validateQuestion()`  [INFERRED]
  docs/THIET-KE-V2.md → shared/src/validate.ts
- `Chung` --references--> `AuthInput()`  [INFERRED]
  docs/UI.md → frontend/src/features/auth/AuthLayout.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Quy trình font cho bản in** — scripts_print_fonts, frontend_src_lib_printfonts, frontend_src_lib_mathmlpolish, frontend_src_components_examsheet_examsheet [INFERRED 0.85]

## Communities (100 total, 6 thin omitted)

### Community 0 - "Learning analytics"
Cohesion: 0.05
Nodes (54): ChartBox(), ChartTable, EmptyChart(), FILL, ratioColor(), scoreColor(), STROKE, Tip (+46 more)

### Community 1 - "Lists and parent pages"
Cohesion: 0.12
Nodes (53): StatusChip(), StatusIcon(), ChartLineUp, ClipboardText, Fire, Heart, Lightning, ListChecks (+45 more)

### Community 2 - "Session calendar"
Cohesion: 0.07
Nodes (50): CalendarBlank, Clock, Stars(), Dot(), EmptyDay(), Entry(), MonthGrid(), MonthStats() (+42 more)

### Community 3 - "Tutor dashboard and charts"
Cohesion: 0.07
Nodes (46): Sparkline(), CalendarPlus, CaretRight, Hourglass, House, PencilSimpleLine, TrendDown, Wallet (+38 more)

### Community 4 - "Backend app and routes"
Cohesion: 0.12
Nodes (34): app, AppEnv, AuthUser, Bindings, nowIso(), conflict(), forbidden(), HttpError (+26 more)

### Community 5 - "Salary and fee reports"
Cohesion: 0.11
Nodes (43): num(), rows(), strOrNull(), monthParam(), salaryRoutes, settingsBody(), settingsRoutes, loadSession() (+35 more)

### Community 6 - "Exam runner and results"
Cohesion: 0.09
Nodes (40): ArrowsOut, CloudArrowUp, ImageSquare, PauseCircle, ShieldCheck, WarningCircle, McqInput(), TfInput() (+32 more)

### Community 7 - "Exam and question building"
Cohesion: 0.09
Nodes (36): 3. Bố cục, ArrowDown, ArrowUp, DotsSixVertical, FileArrowUp, FilePlus, Files, Plus (+28 more)

### Community 8 - "Icon library"
Cohesion: 0.06
Nodes (43): Bars, Bird, CalendarStats, CaretUp, CheckSquare, Coin, Crown, Diamond (+35 more)

### Community 9 - "Question editing dialogs"
Cohesion: 0.08
Nodes (26): ConfirmDialog(), Info, Key, BtnProps, CARD_SHADOW, Delta(), FilterChip(), InfoTip() (+18 more)

### Community 10 - "Answer grading"
Cohesion: 0.08
Nodes (36): FamilyState, DEFAULT_POINTS, emptyAnswer(), gradeExam(), GradeItem, gradeQuestion(), GradeSummary, isValidShortAnswer() (+28 more)

### Community 11 - "Dialogs and notifications"
Cohesion: 0.13
Nodes (29): Dialog(), PaperPlaneTilt, Presentation, Printer, Trash, X, SidePanel(), Ctx (+21 more)

### Community 12 - "Login security and rate limits"
Cohesion: 0.12
Nodes (29): rateLimited(), safeEqual(), assertAllowed(), assertIpAllowed(), assertUserAllowed(), clientIp(), IP_WINDOW_MS, ipKey() (+21 more)

### Community 13 - "Date and time pickers"
Cohesion: 0.14
Nodes (27): DatePicker(), close(), commit(), focusDay(), onGridKey(), openIt(), pick(), place() (+19 more)

### Community 14 - "Form controls and payment QR"
Cohesion: 0.19
Nodes (25): DownloadSimple, QrCode, Sparkle, useToast(), Button(), Field(), FormErrors(), Skeleton() (+17 more)

### Community 15 - "Attempt services"
Cohesion: 0.10
Nodes (20): attemptRoutes, ATTEMPT_SELECT, buildResult(), buildStart(), isPastTimeLimit(), loadExamItems(), mergeAnswers(), parseSnapshot() (+12 more)

### Community 16 - "TypeScript settings"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 17 - "Database schema"
Cohesion: 0.11
Nodes (27): assignments, attempts, exam_questions, exams, idx_ps_student, idx_q_list, idx_q_topic, idx_users_role (+19 more)

### Community 18 - "Tutor routes and title bar search"
Cohesion: 0.11
Nodes (26): Books, CalendarCheck, GearSix, MagnifyingGlass, UsersThree, useDebounced(), TutorApp, Students() (+18 more)

### Community 19 - "Fees and money"
Cohesion: 0.17
Nodes (26): Cell, million(), oldDebt(), PayMark(), PaymentGrid(), cell(), PaymentLegend(), payState() (+18 more)

### Community 20 - "LaTeX parsing"
Cohesion: 0.11
Nodes (25): In đề sau khi giao, findClose(), findCommand(), mergeText(), normalizeTikz(), ParseDefaults, ParsedQuestion, ParseError (+17 more)

### Community 21 - "Exam structure"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 22 - "Generator core"
Cohesion: 0.10
Nodes (17): ALGEBRA, CALCULUS, makeRng(), shuffle(), Retry, Template, DATA, EXTRA (+9 more)

### Community 23 - "Printed exam sheet and fonts"
Cohesion: 0.12
Nodes (23): Báo cáo tháng gửi phụ huynh, AnswerKey(), ans(), Box(), ExamSheet(), FontKeyContext, FontSelect(), PrintOptions() (+15 more)

### Community 24 - "Data and probability generator"
Cohesion: 0.11
Nodes (21): lp(), niceVec(), Rng, table(), tf(), vec(), C, CTX (+13 more)

### Community 25 - "Rich text caret handling"
Cohesion: 0.20
Nodes (25): ensureCaretSpots(), fromDom(), isChip(), isTail(), offsetOf(), walk(), placeCaret(), walk() (+17 more)

### Community 26 - "Achievement celebration"
Cohesion: 0.11
Nodes (20): motion@^12.0.0, AchievementShow(), celebrate(), cannons(), firework(), n(), Fire, AppWindow (+12 more)

### Community 27 - "AI exam prompts"
Cohesion: 0.12
Nodes (17): Copy, useCopy(), analyze(), PromptPanel(), subtopicsOf(), parseExTest(), buildPrompt(), DEFAULT_COUNTS (+9 more)

### Community 28 - "Geometry generator"
Cohesion: 0.11
Nodes (23): cross(), dot(), num(), par(), plane(), pt(), sqrt(), sub() (+15 more)

### Community 29 - "Exam administration"
Cohesion: 0.14
Nodes (21): parseJson(), Row, badRequest(), str(), checkNewPassword(), checkUsername(), assertQuestionsExist(), examRoutes (+13 more)

### Community 30 - "Frontend dev packages"
Cohesion: 0.12
Nodes (20): devDependencies, tailwindcss@^4.1.0, @tailwindcss/vite@^4.1.0, @types/canvas-confetti@^1.9.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, vite@^8.4.0, @vitejs/plugin-react@^5.0.0 (+12 more)

### Community 31 - "Rewards and levels"
Cohesion: 0.17
Nodes (21): Star, AchievementCard(), byShine(), Earned, familyStates(), GoalBar(), goalText(), PraiseList() (+13 more)

### Community 32 - "Shared types"
Cohesion: 0.10
Nodes (22): Thống kê — `/api/stats`, ClassRow, ApiError, CHOICES, Exam, ExamQuestionRef, ExamSummary, FeeReport (+14 more)

### Community 33 - "App shell and login layout"
Cohesion: 0.18
Nodes (19): AppShell(), link(), top(), warm(), GroupLinks(), groupOn(), TopGroup(), within() (+11 more)

### Community 34 - "Quick exam page"
Cohesion: 0.14
Nodes (18): ArrowsClockwise, MagicWand, Segmented(), AssignFields(), defaultAssignOptions(), asInput(), asQuestion(), GEN_TOPICS (+10 more)

### Community 35 - "Question display and form"
Cohesion: 0.17
Nodes (19): ResultBadge(), Check, MathText, QuestionView(), TYPE_ICONS, TYPE_SHORT, TypeChip(), Chip() (+11 more)

### Community 36 - "LaTeX import and tabs"
Cohesion: 0.16
Nodes (19): PencilSimple, Warning, XCircle, itemId(), NumberStrip(), ScrollItems(), scrollToItem(), rovingKeys() (+11 more)

### Community 37 - "Print fonts"
Cohesion: 0.15
Nodes (17): MathEngine, activate(), chooseOwnFont(), OWN_MATH_FAMILY, restoreOwnFont(), Saved, store(), tables() (+9 more)

### Community 38 - "Frontend API client"
Cohesion: 0.12
Nodes (19): AiGenerateInput, ApiError, AutoSheetInput, CreateUserInput, DEFAULT_ERROR, del(), get(), Method (+11 more)

### Community 39 - "Backend dependencies"
Cohesion: 0.11
Nodes (20): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, @toan12/shared, name (+12 more)

### Community 40 - "Font build script and licences"
Cohesion: 0.13
Nodes (9): GUST Font License, SIL Open Font License 1.1, Dùng đúng MTPro2, Font cho bản in đề, STIX Two Math thay XITS Math, Đổi nét CFF sang TrueType, build(), rename() (+1 more)

### Community 41 - "Frontend libraries"
Cohesion: 0.10
Nodes (19): dependencies, dompurify@^3.3.0, @fontsource/arimo@^5.3.1, @fontsource/be-vietnam-pro@^5.2.0, @fontsource/tinos@^5.3.1, mathlive@^0.111.4, modern-screenshot@^4.7.0, react@^19.2.0 (+11 more)

### Community 42 - "Rich text conversion"
Cohesion: 0.17
Nodes (18): environmentEnd(), ESCAPES, escapeText(), isBlock(), MARK_COMMANDS, Marks, markText(), parseInto() (+10 more)

### Community 43 - "Deployment and limits"
Cohesion: 0.13
Nodes (17): Hono và D1, Hợp đồng API, Bản dùng thử với dữ liệu mẫu, Triển khai Cloudflare, Băm mật khẩu PBKDF2 và giới hạn CPU, Giới hạn của kiến trúc và hướng tối ưu, Giới hạn và cách xử lý với cùng công cụ, Hạn mức gói miễn phí (+9 more)

### Community 44 - "Question form model"
Cohesion: 0.21
Nodes (17): SnapItem, PickedQuestion, QView, blankForm(), QuestionFormState, toAnswer(), toFormState(), toQuestionInput() (+9 more)

### Community 45 - "Exam safeguards"
Cohesion: 0.18
Nodes (15): Giám sát làm bài, clearGuard(), GuardWarning, isEditable(), isLeave(), KEY(), load(), newEventId() (+7 more)

### Community 46 - "Assignment fields"
Cohesion: 0.26
Nodes (15): assignedText(), CheckRow(), dueError(), DueField(), DueSummary(), pill(), StudentPicker(), useSettings() (+7 more)

### Community 47 - "AI question generation"
Cohesion: 0.18
Nodes (12): aiRoutes, parseRequest(), buildPrompt(), call(), DEFAULT_MODEL, extractText(), generateQuestions(), GenerateRequest (+4 more)

### Community 48 - "Maths rendering"
Cohesion: 0.20
Nodes (15): cache, escapeHtml(), KATEX, ListState, MathTextImpl(), Props, renderContent(), sanitizeSvg() (+7 more)

### Community 49 - "Interface and API concepts"
Cohesion: 0.13
Nodes (12): Gợi ý câu hỏi, Khoá đăng nhập khi sai nhiều lần, Lịch dạy cố định, Tạm dừng và tiếp tục, Xoá học sinh và phụ huynh, Dashboard kết quả học tập, Ghi buổi học cạnh lịch, Thành tựu và huy chương (+4 more)

### Community 50 - "Student and parent apps"
Cohesion: 0.19
Nodes (14): NavItem, IconProps, Route, ParentApp, StudentApp, NotFoundPage(), NAV, ParentApp() (+6 more)

### Community 51 - "Student sessions and hooks"
Cohesion: 0.20
Nodes (12): MonthFilter(), PhoneMonthFilter(), StudentSessions(), useMonthParam(), downloadText(), useClearParams(), useMediaQuery(), useNoScroll() (+4 more)

### Community 52 - "D1 test doubles"
Cohesion: 0.19
Nodes (6): FakeStatement, isRead(), Meta, meta(), norm(), Result

### Community 53 - "SQLite types"
Cohesion: 0.13
Nodes (5): ImportMeta, node:sqlite, DatabaseSync, RunResult, StatementSync

### Community 54 - "Exam presentation"
Cohesion: 0.23
Nodes (13): canvas-confetti@^1.9.3, ArrowRight, CornersOut, Eye, EyeSlash, Lightbulb, Pause, Play (+5 more)

### Community 55 - "Shared package"
Cohesion: 0.13
Nodes (14): exports, ./generator, ./i18n, ./locales/en, ./prompts, main, name, private (+6 more)

### Community 56 - "Extension topic generator"
Cohesion: 0.20
Nodes (14): mcq(), mcqNum(), near(), retryIf(), short(), B, D, det3() (+6 more)

### Community 57 - "User queries"
Cohesion: 0.30
Nodes (12): chunk(), groupBy(), multiInsert(), rowToParent(), rowToStudent(), rowToUser(), questionRows(), byName() (+4 more)

### Community 58 - "API reference"
Cohesion: 0.14
Nodes (14): Buổi học — `/api/sessions`, Hợp đồng API (v1), Khích lệ — `/api/praises`, `/api/progress`, Lương / học phí — `/api/salary`, Người dùng — `/api/users` (chỉ gia sư), Quy ước chung, v2 (2026-11-27), Xác thực — `/api/auth` (+6 more)

### Community 59 - "Question edit dialog"
Cohesion: 0.18
Nodes (9): Câu hỏi — `/api/questions` (chỉ gia sư), Props, useQuestionForm(), QuestionEditDialog, QuestionEditDialog, QuestionInput, LIMITS, validateExam() (+1 more)

### Community 60 - "System design"
Cohesion: 0.14
Nodes (13): 1. Phạm vi, 2. Phi chức năng, 3. Kiến trúc, 4. Quyết định quan trọng (ADR), 5. Bảo mật, 6. Rủi ro & mở rộng, 7. Skill đã dùng, ADR-1: Cloudflare Workers + D1 thay vì Supabase / Firebase (+5 more)

### Community 61 - "Interface specification"
Cohesion: 0.14
Nodes (14): 1. Nền tảng, 2. Màu, chữ, hình khối, 4. Component chính (thư mục `src/components`), 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6. Trang, 6b. Quy tắc trải nghiệm bắt buộc, 7. Hiệu năng, Chung (+6 more)

### Community 62 - "Formula dialog"
Cohesion: 0.21
Nodes (12): katex@^0.19.1, FormulaDialog(), FormulaValue, Inner(), insert(), loadMathLive(), PALETTE, paletteHtml (+4 more)

### Community 63 - "Routing and login state"
Cohesion: 0.20
Nodes (12): queryClient, setUnauthorizedHandler(), AuthCtx, AuthProvider(), Ctx, homeFor(), ME_KEY, RequireRole() (+4 more)

### Community 64 - "Short answer inputs"
Cohesion: 0.29
Nodes (13): Backspace, clean(), ShortInput(), backspace(), commit(), focusCell(), onKey(), onPaste() (+5 more)

### Community 65 - "YAML conversion"
Cohesion: 0.23
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 66 - "Version two tests"
Cohesion: 0.18
Nodes (5): FakeD1, ids, login, TABLES, createEnv()

### Community 67 - "Workspace dependencies"
Cohesion: 0.18
Nodes (11): devDependencies, typescript@~5.9.3, vitest@^4.0.0, license, name, private, type, version (+3 more)

### Community 68 - "English README"
Cohesion: 0.15
Nodes (12): Ra đề nhanh, Architecture, Deployment, Documentation, Features, Free question generator, License, Open source used (+4 more)

### Community 69 - "Demo and exam files"
Cohesion: 0.17
Nodes (6): backend, done, questions(), root, seed(), store

### Community 70 - "Algebra generator"
Cohesion: 0.15
Nodes (11): B, E, F, G, M, O, PI, Q (+3 more)

### Community 71 - "Generator maths helpers"
Cohesion: 0.21
Nodes (11): cap(), comb(), fact(), frac(), fterm(), gcd(), Made, NICE (+3 more)

### Community 72 - "Calculus generator"
Cohesion: 0.18
Nodes (10): A, at(), cubic(), f(), D, I, L, deriv() (+2 more)

### Community 73 - "Reward facts"
Cohesion: 0.33
Nodes (10): count(), Counts, emptyCounts(), factFromGrading(), loadFacts(), loadPraises(), loadProgress(), rowToPraise() (+2 more)

### Community 74 - "Project structure document"
Cohesion: 0.18
Nodes (9): 1. Vấn đề của cấu trúc hiện tại, 2. Cây đề xuất, 3. Thứ tự nên làm, 4. Chỗ khác nên sửa, Cấu trúc dự án, Cấu trúc dự án: hiện tại và đề xuất, questionPicker, Trình soạn trực quan (+1 more)

### Community 75 - "Version two design"
Cohesion: 0.18
Nodes (10): 1. Phạm vi, 2. Phi chức năng (giả định), 3. Dữ liệu (migration 0004), 4. API mới, 5. Kiến trúc, 6. Quyết định (ADR ngắn), 7. Rủi ro, 8. Lộ trình (+2 more)

### Community 76 - "Rich text editor nodes"
Cohesion: 0.24
Nodes (10): FunctionIcon, chipData, chipHtml(), ChipNode, makeChip(), Props, Snapshot, TIKZ_SAMPLE (+2 more)

### Community 77 - "Vietnamese README"
Cohesion: 0.20
Nodes (9): Ba dạng câu chấm tự động, Bắt đầu nhanh, Giấy phép, Hình ảnh, Kiến trúc, Mã nguồn mở đã dùng, Tài liệu, Tính năng (+1 more)

### Community 78 - "AI tests"
Cohesion: 0.25
Nodes (6): good, reqBase, collectKeys(), migrationFiles, Res, SETUP_TOKEN

### Community 79 - "API tests"
Cohesion: 0.22
Nodes (5): ids, mcqInput, month, shortInput, tfInput

### Community 80 - "MathML polishing for print"
Cohesion: 0.25
Nodes (7): In đề và chọn font, temml@^0.14.1, polishMathml(), SCRIPTS, walk(), loadTemml(), temml

### Community 81 - "Status badges"
Cohesion: 0.22
Nodes (8): STATUS_ICON, STATUS_TONE, Circle, Icon, MinusCircle, PanelProps, Group, STATUS_LABELS

### Community 82 - "Workspace scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:migrate:local, demo, deploy, dev:api, dev:web, test (+1 more)

### Community 84 - "Exam seeding script"
Cohesion: 0.25
Nodes (5): args, base, { exam, questions }, input, username

### Community 86 - "Prompt document"
Cohesion: 0.29
Nodes (6): Cách dùng, Prompt 1: sinh cả đề 22 câu, Prompt 2: sinh một câu, Prompt mẫu để sinh đề bằng AI, Sửa phần YÊU CẦU, Định dạng ex_test cho AI

### Community 87 - "Local backend"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 88 - "Installation guide"
Cohesion: 0.33
Nodes (5): Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn), Chạy trên máy, Cài đặt và triển khai, Đưa lên Cloudflare (miễn phí), Đề soạn sẵn (`exams/`)

### Community 89 - "Sphere exam"
Cohesion: 0.47
Nodes (6): Bài tập mặt cầu 30 câu, Lời giải PDF mã 101, Đề PDF mã 101, Đáp án Word mã 101, Đề Word mã 101, Ma trận mặt cầu 22 câu

### Community 90 - "Oral reviews"
Cohesion: 0.33
Nodes (5): Question, FILL_CARD, ORAL_OUTCOMES, OralOutcome, OralReview

### Community 91 - "V2 test helpers"
Cohesion: 0.40
Nodes (3): ids, month, today

### Community 92 - "Assignment and attempt API"
Cohesion: 0.40
Nodes (5): Giao bài — `/api/assignments`, Làm bài — `/api/attempts`, AttemptResult, AttemptStart, PrintableAssignment

### Community 93 - "Frontend scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

### Community 94 - "Sessions page"
Cohesion: 0.50
Nodes (4): scheduleText(), Sessions(), created(), saved()

### Community 95 - "Exam sections"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

## Knowledge Gaps
- **13 isolated node(s):** `Gemini`, `Phiếu học tập`, `Bài tập mặt cầu 30 câu`, `Gợi ý câu hỏi`, `Khoá đăng nhập khi sai nhiều lần` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 591 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `t()` connect `Exam runner and results` to `Learning analytics`, `Lists and parent pages`, `Session calendar`, `Tutor dashboard and charts`, `Exam and question building`, `Question editing dialogs`, `Answer grading`, `Dialogs and notifications`, `Date and time pickers`, `Form controls and payment QR`, `Tutor routes and title bar search`, `Fees and money`, `LaTeX parsing`, `Generator core`, `Printed exam sheet and fonts`, `Rich text caret handling`, `Achievement celebration`, `AI exam prompts`, `Rewards and levels`, `Shared types`, `App shell and login layout`, `Quick exam page`, `Question display and form`, `LaTeX import and tabs`, `Print fonts`, `Frontend API client`, `Assignment fields`, `Maths rendering`, `Student and parent apps`, `Exam presentation`, `Question edit dialog`, `Formula dialog`, `Short answer inputs`, `Rich text editor nodes`, `Status badges`, `Oral reviews`, `Sessions page`?**
  _High betweenness centrality (0.167) - this node is a cross-community bridge._
- **What connects `Gemini`, `Phiếu học tập`, `Bài tập mặt cầu 30 câu` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Learning analytics` be split into smaller, more focused modules?**
  _Cohesion score 0.05242566510172144 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Workspace dependencies` to `Learning analytics`, `Session calendar`, `Answer grading`, `Login security and rate limits`, `Generator core`, `AI exam prompts`, `Rich text conversion`, `Version two tests`, `AI tests`, `API tests`, `Version three tests`, `V2 test helpers`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Lists and parent pages` be split into smaller, more focused modules?**
  _Cohesion score 0.11686938127974617 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `Backend app and routes` to `Salary and fee reports`, `Login security and rate limits`, `Attempt services`, `Exam administration`, `Backend dependencies`, `AI question generation`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `Session calendar` be split into smaller, more focused modules?**
  _Cohesion score 0.07062146892655367 - nodes in this community are weakly interconnected._