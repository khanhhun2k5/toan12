# Graph Report - toan12  (2026-12-25)

## Corpus Check
- 211 files · ~197,219 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 27 file(s) not represented in the graph (top: .woff2 16, (none) 4, .tex 4)

## Summary
- 2020 nodes · 7459 edges · 101 communities (92 shown, 9 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Test client
- D1 test doubles
- Version two tests
- AI question generation
- Login sessions
- LaTeX parsing
- Question form model
- Shared types and API client
- Printed exam sheet
- Icon library
- Calendar and cards
- Exam safeguards
- Achievements and rewards
- Rich text editing
- Maths rendering
- Assignment services
- Quick assignment
- Learning analytics
- Learning charts
- Exam and question building
- User queries
- App shell and login layout
- AI exam prompts
- Question editing dialogs
- SQLite types
- Random numbers
- Answer inputs
- Layout and dialogs
- Attempt services
- Session controls
- Routing and common pages
- Salary and fee reports
- Learning dashboard
- Geometry generator
- Translations
- Fees and money
- Print fonts
- Exam runner
- Student details
- LaTeX import page
- Student management
- AI tests
- Presentation and form inputs
- Generator core
- Tutor dashboard
- Answer grading
- Extension topic generator
- TikZ figures
- Reward facts
- Generator maths helpers
- Lists and parent pages
- Results and printing
- Monthly fee report
- Vite configuration
- Status badges
- Demo and exam files
- Frontend libraries
- YAML conversion
- Tutor routes
- Exam administration
- Data and probability generator
- API tests
- Exam seeding script
- Algebra generator
- IP rate limits
- Calculus generator
- Date picker
- Password hashing
- Interface document
- Working space sizing
- V2 test helpers
- Temml
- TypeScript settings
- Exam structure
- Database schema
- Backend dependencies
- Interface specification
- System design
- KaTeX
- Workspace dependencies
- Version two design
- Shared package
- README and API guide
- Deployment and limits
- Workspace scripts
- Local backend
- Installation guide
- Frontend scripts
- Exam sections
- Answer explanations
- Exam blueprint
- English README and fonts
- Frontend package
- Frontend dev packages
- Prompt document
- Tabler icons
- Confetti
- Interface concepts
- Sphere exam

## God Nodes (most connected - your core abstractions)
1. `t()` - 274 edges
2. `cx()` - 123 edges
3. `Button()` - 87 edges
4. `Card()` - 62 edges
5. `react` - 61 edges
6. `Builder()` - 56 edges
7. `Async()` - 50 edges
8. `QuickAssign()` - 48 edges
9. `useToast()` - 47 edges
10. `FormErrors()` - 45 edges

## Surprising Connections (you probably didn't know these)
- `Đáp án Word mã 101` --semantically_similar_to--> `Lời giải PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/dap_an_65506ce8.md → exams/phuong-trinh-mat-cau_out/dap_an.pdf
- `Đề Word mã 101` --semantically_similar_to--> `Đề PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/de_101_23cf30a6.md → exams/phuong-trinh-mat-cau_out/de_101.pdf
- `Học sinh `/s`` --references--> `encouragement()`  [INFERRED]
  docs/UI.md → shared/src/rewards.ts
- `Trang đăng nhập` --references--> `AuthLayout()`  [INFERRED]
  docs/UI.md → frontend/src/features/auth/AuthLayout.tsx
- `Chung` --references--> `AuthInput()`  [INFERRED]
  docs/UI.md → frontend/src/features/auth/AuthLayout.tsx

## Import Cycles
- None detected.

## Communities (101 total, 9 thin omitted)

### Community 49 - "D1 test doubles"
Cohesion: 0.19
Nodes (6): FakeStatement, Meta, Result, isRead(), meta(), norm()

### Community 56 - "Version two tests"
Cohesion: 0.18
Nodes (5): FakeD1, createEnv(), ids, login, TABLES

### Community 36 - "AI question generation"
Cohesion: 0.19
Nodes (13): HttpError, GenerateRequest, RawQuestion, rateLimited(), buildPrompt(), call(), extractText(), generateQuestions() (+5 more)

### Community 7 - "Login sessions"
Cohesion: 0.17
Nodes (20): AppEnv, AuthUser, SessionPayload, Bindings, Role, unauthenticated(), clearSession(), issueSession() (+12 more)

### Community 30 - "LaTeX parsing"
Cohesion: 0.12
Nodes (25): QuestionInput, Props, ParsedQuestion, ParseError, ParseResult, Segment, analyze(), isValidShortAnswer() (+17 more)

### Community 35 - "Question form model"
Cohesion: 0.13
Nodes (21): SnapItem, Made, QuestionFormState, QView, GradeItem, SubmissionFact, SkillCell, Template (+13 more)

### Community 29 - "Shared types and API client"
Cohesion: 0.05
Nodes (60): PrintableQuestion, QuestionForStudent, AttemptResult, FeeReportAssignment, PrintableAssignment, AssignInput, IntegrityEvent, ParentChild (+52 more)

### Community 71 - "Printed exam sheet"
Cohesion: 0.21
Nodes (15): Props, SheetQuestion, AnswerKey(), ans(), Box(), ExamSheet(), FontSelect(), optionCols() (+7 more)

### Community 15 - "Icon library"
Cohesion: 0.06
Nodes (46): PanelProps, Icon, Src, burst(), Laurel(), Medal(), Ribbon(), ArrowUp (+38 more)

### Community 4 - "Calendar and cards"
Cohesion: 0.11
Nodes (37): Props, SessionPlan, AppSettings, TeachingDay, Session, focusDay(), onGridKey(), Stars() (+29 more)

### Community 47 - "Exam safeguards"
Cohesion: 0.21
Nodes (13): Stored, IntegrityEventInput, GuardWarning, IntegrityKind, clearGuard(), isEditable(), isLeave(), KEY() (+5 more)

### Community 40 - "Achievements and rewards"
Cohesion: 0.11
Nodes (25): FamilyState, BadgeDef, BadgeFamily, Earned, BadgeGroup, BadgeTier, RewardState, BadgeFamilyId (+17 more)

### Community 5 - "Rich text editing"
Cohesion: 0.06
Nodes (68): Props, FormulaValue, ChipNode, Snapshot, Marks, RichNode, FormulaDialog(), Inner() (+60 more)

### Community 90 - "Maths rendering"
Cohesion: 0.29
Nodes (9): Props, ListState, MathEngine, escapeHtml(), MathTextImpl(), renderContent(), textToHtml(), cache (+1 more)

### Community 68 - "Assignment services"
Cohesion: 0.23
Nodes (12): Assignment, ListOptions, StatusInput, AssignmentStatus, rowToAssignment(), computeStatus(), classRows(), learningData() (+4 more)

### Community 24 - "Quick assignment"
Cohesion: 0.10
Nodes (40): AssignOptions, Source, AssignmentKind, assignedText(), AssignFields(), CheckRow(), defaultAssignOptions(), dueError() (+32 more)

### Community 39 - "Learning analytics"
Cohesion: 0.08
Nodes (38): LearningAttempt, LearningFact, HistogramColors, Alert, ClassRow, DayCell, GapRow, LearningData (+30 more)

### Community 18 - "Learning charts"
Cohesion: 0.14
Nodes (21): Tip, ChartTable, ChartBox(), EmptyChart(), ratioColor(), scoreColor(), trunc(), useTip() (+13 more)

### Community 1 - "Exam and question building"
Cohesion: 0.09
Nodes (39): Item, Mode, Part, QuestionFormApi, Usage, Question, Pager(), QuestionView() (+31 more)

### Community 10 - "User queries"
Cohesion: 0.28
Nodes (13): User, Row, ParentInfo, StudentInfo, chunk(), groupBy(), multiInsert(), rowToParent() (+5 more)

### Community 16 - "App shell and login layout"
Cohesion: 0.13
Nodes (25): IconProps, NavItem, AuthInputProps, AppShell(), link(), top(), warm(), GroupLinks() (+17 more)

### Community 59 - "AI exam prompts"
Cohesion: 0.15
Nodes (14): PromptOptions, subtopicsOf(), buildPrompt(), request(), GRADES, DEFAULT_COUNTS, LEVEL_NAME, ORDER (+6 more)

### Community 26 - "Question editing dialogs"
Cohesion: 0.11
Nodes (17): BtnProps, Tone, Variant, ConfirmDialog(), FilterChip(), InfoTip(), QuestionEditDialog(), QuestionForm() (+9 more)

### Community 50 - "SQLite types"
Cohesion: 0.13
Nodes (5): ImportMeta, DatabaseSync, RunResult, StatementSync, node:sqlite

### Community 94 - "Random numbers"
Cohesion: 0.38
Nodes (3): Rng, niceVec(), tf()

### Community 0 - "Answer inputs"
Cohesion: 0.21
Nodes (16): TfValue, Choice, clean(), McqInput(), ShortInput(), backspace(), commit(), focusCell() (+8 more)

### Community 11 - "Layout and dialogs"
Cohesion: 0.12
Nodes (29): NumberItem, ToastApi, ToastItem, Way, Dialog(), TfInput(), NumberStrip(), Page() (+21 more)

### Community 12 - "Attempt services"
Cohesion: 0.09
Nodes (40): IntegrityReport, num(), parseJson(), conflict(), forbidden(), notFound(), assertCanViewStudent(), studentScope() (+32 more)

### Community 2 - "Session controls"
Cohesion: 0.13
Nodes (38): FormState, TimeSelect(), useToast(), Button(), Card(), FormErrors(), Skeleton(), PaymentQrForm() (+30 more)

### Community 20 - "Routing and common pages"
Cohesion: 0.10
Nodes (33): AuthCtx, AuthInput(), setUnauthorizedHandler(), AuthProvider(), homeFor(), RequireRole(), resetSessionCache(), useAuth() (+25 more)

### Community 23 - "Salary and fee reports"
Cohesion: 0.14
Nodes (32): FeeReport, SessionSheet, rows(), strOrNull(), monthParam(), settingsBody(), loadSession(), parseInput() (+24 more)

### Community 25 - "Learning dashboard"
Cohesion: 0.14
Nodes (24): Viewer, Delta(), SectionTitle(), Board(), FocusCard(), GapCard(), Kpis(), one() (+16 more)

### Community 27 - "Geometry generator"
Cohesion: 0.12
Nodes (22): V3, cross(), dot(), num(), par(), plane(), pt(), short() (+14 more)

### Community 28 - "Translations"
Cohesion: 0.12
Nodes (13): Arg, Dictionary, Lang, initLanguage(), storedLang(), switchLanguage(), fill(), setLanguage() (+5 more)

### Community 3 - "Fees and money"
Cohesion: 0.16
Nodes (25): Cell, State, million(), oldDebt(), PayMark(), PaymentGrid(), cell(), PaymentLegend() (+17 more)

### Community 31 - "Print fonts"
Cohesion: 0.14
Nodes (18): Saved, Choice, FontOption, activate(), chooseOwnFont(), restoreOwnFont(), store(), tables() (+10 more)

### Community 32 - "Exam runner"
Cohesion: 0.13
Nodes (24): Draft, ExamView, SaveState, StudentAnswer, fmtDuration(), useNow(), DRAFT_KEY(), readDraft() (+16 more)

### Community 33 - "Student details"
Cohesion: 0.27
Nodes (9): Tab, StreakFlame(), XpBar(), RewardsBoard(), Tabs(), StudentDetail(), Heart, Question (+1 more)

### Community 34 - "LaTeX import page"
Cohesion: 0.14
Nodes (28): Mode, Pane, itemId(), ScrollItems(), scrollToItem(), Field(), Select(), TextArea() (+20 more)

### Community 37 - "Student management"
Cohesion: 0.12
Nodes (30): QuestionSource, Person, Tab, Sparkline(), PanelField(), Async(), EmptyState(), LinkButton() (+22 more)

### Community 42 - "AI tests"
Cohesion: 0.14
Nodes (8): Res, collectKeys(), good, reqBase, migrationFiles, SETUP_TOKEN, ids, login

### Community 44 - "Presentation and form inputs"
Cohesion: 0.13
Nodes (21): Fire, AchievementShow(), celebrate(), cannons(), firework(), n(), fmtClock(), usePrefersReducedMotion() (+13 more)

### Community 45 - "Generator core"
Cohesion: 0.14
Nodes (13): Retry, makeRng(), shuffle(), candidates(), generateQuestions(), makeQuestion(), ALGEBRA, CALCULUS (+5 more)

### Community 46 - "Tutor dashboard"
Cohesion: 0.17
Nodes (18): Signal, greeting(), Dashboard(), matches(), rank(), Rows(), StudentRow(), StudentsAndIncome() (+10 more)

### Community 52 - "Answer grading"
Cohesion: 0.17
Nodes (17): GradeSummary, QuestionResult, same(), emptyAnswer(), gradeExam(), gradeQuestion(), round2(), sanitizeAnswer() (+9 more)

### Community 74 - "Extension topic generator"
Cohesion: 0.18
Nodes (14): M3, lp(), near(), retryIf(), vec(), dist(), det3(), graphical() (+6 more)

### Community 76 - "TikZ figures"
Cohesion: 0.24
Nodes (12): TikzError, sanitizeSvg(), FiguresPanel(), applyPaste(), render(), ensureTikzFonts(), escapeForScript(), renderOne() (+4 more)

### Community 87 - "Reward facts"
Cohesion: 0.33
Nodes (10): Counts, Praise, count(), emptyCounts(), factFromGrading(), loadFacts(), loadPraises(), loadProgress() (+2 more)

### Community 89 - "Generator maths helpers"
Cohesion: 0.24
Nodes (9): Statement, frac(), fterm(), gcd(), sphere(), sq(), sqrt(), sub() (+1 more)

### Community 9 - "Lists and parent pages"
Cohesion: 0.13
Nodes (40): Tab, StatusChip(), StatusIcon(), Fit(), AssignmentFilters(), AssignmentRow(), StudentAssignments(), useAssignmentFilters() (+32 more)

### Community 14 - "Results and printing"
Cohesion: 0.16
Nodes (18): ErrorState(), PageSkeleton(), fmtDateTime(), PrintAssignment(), DoExam(), AnswerCompare(), Result(), ResultBody() (+10 more)

### Community 19 - "Monthly fee report"
Cohesion: 0.19
Nodes (20): MonthPicker(), MonthTiles(), go(), PhoneMonth(), MonthFilter(), PhoneMonthFilter(), StudentSessions(), useMonthParam() (+12 more)

### Community 22 - "Vite configuration"
Cohesion: 0.20
Nodes (7): devNoCsp(), @tailwindcss/vite@^4.1.0, vite@^8.4.0, @vitejs/plugin-react@^5.0.0, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 38 - "Status badges"
Cohesion: 0.38
Nodes (6): ResultBadge(), STATUS_ICON, STATUS_TONE, MinusCircle, XCircle, STATUS_LABELS

### Community 41 - "Demo and exam files"
Cohesion: 0.17
Nodes (6): questions(), seed(), backend, done, root, store

### Community 43 - "Frontend libraries"
Cohesion: 0.13
Nodes (15): savePng(), dependencies, dompurify@^3.3.0, @fontsource/be-vietnam-pro@^5.2.0, @fontsource/tinos@^5.3.1, modern-screenshot@^4.7.0, react@^19.2.0, react-router@^7.9.0 (+7 more)

### Community 53 - "YAML conversion"
Cohesion: 0.21
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 58 - "Tutor routes"
Cohesion: 0.27
Nodes (12): TutorApp(), Wallet, ExamBuilder, FeeReport, ImportPage, NAV, Present, PrintExam (+4 more)

### Community 6 - "Exam administration"
Cohesion: 0.11
Nodes (33): nowIso(), badRequest(), parsePaging(), readJson(), str(), validation(), newId(), requireRole() (+25 more)

### Community 60 - "Data and probability generator"
Cohesion: 0.15
Nodes (17): comb(), fact(), table(), grouped(), law(), med(), quant(), F() (+9 more)

### Community 64 - "API tests"
Cohesion: 0.22
Nodes (6): login(), ids, mcqInput, month, shortInput, tfInput

### Community 69 - "Exam seeding script"
Cohesion: 0.25
Nodes (5): args, base, { exam, questions }, input, username

### Community 78 - "Algebra generator"
Cohesion: 0.15
Nodes (13): cap(), mcq(), mcqNum(), poly(), scan(), B, E, F (+5 more)

### Community 8 - "IP rate limits"
Cohesion: 0.24
Nodes (13): assertAllowed(), assertIpAllowed(), assertUserAllowed(), clientIp(), ipKey(), normalizeIp(), recordFailure(), recordIpFailure() (+5 more)

### Community 80 - "Calculus generator"
Cohesion: 0.15
Nodes (11): at(), cubic(), f(), deriv(), integral(), join(), topic(), A (+3 more)

### Community 86 - "Date picker"
Cohesion: 0.27
Nodes (11): DatePicker(), close(), commit(), openIt(), pick(), place(), pad(), parse() (+3 more)

### Community 91 - "Password hashing"
Cohesion: 0.50
Nodes (7): safeEqual(), b64(), derive(), dummyVerify(), hashPassword(), unb64(), verifyPassword()

### Community 93 - "Interface document"
Cohesion: 0.25
Nodes (8): downloadText(), run(), toExTest(), 6. Trang, Chung, Gia sư `/t`, Học sinh `/s`, Phụ huynh `/p`

### Community 96 - "Working space sizing"
Cohesion: 0.40
Nodes (4): mathLength(), solutionLines(), BY_LEVEL, EXTRA

### Community 97 - "V2 test helpers"
Cohesion: 0.40
Nodes (3): ids, month, today

### Community 13 - "TypeScript settings"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 17 - "Exam structure"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 21 - "Database schema"
Cohesion: 0.11
Nodes (27): assignments, attempts, exam_questions, exams, idx_ps_student, idx_q_list, idx_q_topic, idx_users_role (+19 more)

### Community 48 - "Backend dependencies"
Cohesion: 0.12
Nodes (19): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, name, private (+11 more)

### Community 51 - "Interface specification"
Cohesion: 0.22
Nodes (8): 1. Nền tảng, 2. Màu, chữ, hình khối, 4. Component chính (thư mục `src/components`), 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6b. Quy tắc trải nghiệm bắt buộc, 7. Hiệu năng, Dashboard kết quả học tập (`features/learning/LearningDashboard.tsx`), Đặc tả giao diện (frontend)

### Community 54 - "System design"
Cohesion: 0.14
Nodes (13): 1. Phạm vi, 2. Phi chức năng, 3. Kiến trúc, 4. Quyết định quan trọng (ADR), 5. Bảo mật, 6. Rủi ro & mở rộng, 7. Skill đã dùng, ADR-1: Cloudflare Workers + D1 thay vì Supabase / Firebase (+5 more)

### Community 61 - "Workspace dependencies"
Cohesion: 0.18
Nodes (11): devDependencies, typescript@~5.9.3, vitest@^4.0.0, license, name, private, type, version (+3 more)

### Community 62 - "Version two design"
Cohesion: 0.18
Nodes (10): 1. Phạm vi, 2. Phi chức năng (giả định), 3. Dữ liệu (migration 0004), 4. API mới, 5. Kiến trúc, 6. Quyết định (ADR ngắn), 7. Rủi ro, 8. Lộ trình (+2 more)

### Community 63 - "Shared package"
Cohesion: 0.13
Nodes (14): exports, ./generator, ./i18n, ./locales/en, ./prompts, main, name, private (+6 more)

### Community 65 - "README and API guide"
Cohesion: 0.13
Nodes (13): 1. Vấn đề của cấu trúc hiện tại, 2. Cây đề xuất, 3. Thứ tự nên làm, 4. Chỗ khác nên sửa, Cấu trúc dự án: hiện tại và đề xuất, Bắt đầu nhanh, Giấy phép, Hình ảnh (+5 more)

### Community 66 - "Deployment and limits"
Cohesion: 0.22
Nodes (8): Giới hạn của kiến trúc và hướng tối ưu, Giới hạn và cách xử lý với cùng công cụ, Hạn mức gói miễn phí, Khi nào mới cần đổi công cụ, Bản dùng thử với dữ liệu mẫu, Băm mật khẩu PBKDF2 và giới hạn CPU, Sao lưu D1 sang R2, Triển khai Cloudflare

### Community 67 - "Workspace scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:migrate:local, demo, deploy, dev:api, dev:web, test (+1 more)

### Community 72 - "Local backend"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 73 - "Installation guide"
Cohesion: 0.33
Nodes (5): Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn), Chạy trên máy, Cài đặt và triển khai, Đưa lên Cloudflare (miễn phí), Đề soạn sẵn (`exams/`)

### Community 77 - "Frontend scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

### Community 79 - "Exam sections"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

### Community 85 - "English README and fonts"
Cohesion: 0.15
Nodes (10): Dùng đúng MTPro2, Font cho bản in đề, Architecture, Deployment, Documentation, Features, License, Open source used (+2 more)

### Community 88 - "Frontend package"
Cohesion: 0.18
Nodes (10): @fontsource/arimo@^5.3.1, motion@^12.0.0, react-dom@^19.2.0, name, private, type, version, @fontsource/arimo (+2 more)

### Community 92 - "Frontend dev packages"
Cohesion: 0.22
Nodes (9): devDependencies, tailwindcss@^4.1.0, @types/canvas-confetti@^1.9.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, tailwindcss, @types/canvas-confetti, @types/react (+1 more)

### Community 95 - "Prompt document"
Cohesion: 0.33
Nodes (5): Cách dùng, Prompt 1: sinh cả đề 22 câu, Prompt 2: sinh một câu, Prompt mẫu để sinh đề bằng AI, Sửa phần YÊU CẦU

### Community 57 - "Interface concepts"
Cohesion: 0.12
Nodes (23): Snapshot đề, TikZJax, Gemini, Phiếu học tập, Hono và D1, Thiết kế hệ thống, Thiết kế v2, Gợi ý câu hỏi (+15 more)

### Community 75 - "Sphere exam"
Cohesion: 0.47
Nodes (6): Bài tập mặt cầu 30 câu, Đáp án Word mã 101, Đề Word mã 101, Ma trận mặt cầu 22 câu, Lời giải PDF mã 101, Đề PDF mã 101

## Knowledge Gaps
- **2 isolated node(s):** `Phiếu học tập`, `Bài tập mặt cầu 30 câu`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 551 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `t()` connect `Session controls` to `Answer inputs`, `Exam and question building`, `Fees and money`, `Calendar and cards`, `Rich text editing`, `Lists and parent pages`, `Layout and dialogs`, `Results and printing`, `App shell and login layout`, `Learning charts`, `Monthly fee report`, `Routing and common pages`, `Quick assignment`, `Learning dashboard`, `Question editing dialogs`, `Translations`, `Shared types and API client`, `LaTeX parsing`, `Print fonts`, `Exam runner`, `Student details`, `LaTeX import page`, `Student management`, `Status badges`, `Learning analytics`, `Achievements and rewards`, `Frontend libraries`, `Presentation and form inputs`, `Tutor dashboard`, `Tutor routes`, `AI exam prompts`, `Printed exam sheet`, `TikZ figures`, `Date picker`, `Maths rendering`, `Interface document`?**
  _High betweenness centrality (0.186) - this node is a cross-community bridge._
- **What connects `Phiếu học tập`, `Bài tập mặt cầu 30 câu` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `LaTeX parsing` be split into smaller, more focused modules?**
  _Cohesion score 0.12315270935960591 - nodes in this community are weakly interconnected._
- **Why does `validateQuestion()` connect `LaTeX parsing` to `Exam and question building`, `Session controls`, `Exam administration`, `LaTeX import page`, `Question form model`, `AI question generation`, `Generator core`, `Answer grading`, `AI exam prompts`, `Version two design`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `Question form model` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Workspace dependencies` to `Calendar and cards`, `Rich text editing`, `Translations`, `LaTeX parsing`, `Learning analytics`, `Achievements and rewards`, `AI tests`, `Generator core`, `Answer grading`, `Version two tests`, `AI exam prompts`, `API tests`, `Password hashing`, `V2 test helpers`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `Shared types and API client` be split into smaller, more focused modules?**
  _Cohesion score 0.046130952380952384 - nodes in this community are weakly interconnected._