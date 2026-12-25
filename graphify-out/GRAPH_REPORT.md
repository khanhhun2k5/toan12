# Graph Report - toan12  (2026-12-25)

## Corpus Check
- 160 files · ~106,834 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1302 nodes · 4357 edges · 65 communities (58 shown, 7 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.91)
- Token cost: unavailable (agent usage not reported)

## Community Hubs (Navigation)
- Results and cards
- Question rendering
- Chart formatting
- Session controls
- Statistics and tuition
- System design
- Authentication limits
- Question list
- Homework assignment
- TypeScript settings
- Question editing
- Worker middleware
- Exam structure
- Database schema
- API client
- Rich text editing
- Exam administration
- Database queries
- Exam runner
- Exam types
- Question service
- LaTeX parsing
- Rich text conversion
- Frontend libraries
- Question import
- Assignment attempts
- Attempt API
- Answer grading
- API tests
- Frontend tooling
- Exam safeguards
- Backend dependencies
- D1 test doubles
- SQLite types
- Exam builder
- YAML conversion
- Formula dialog
- Exam file tests
- Workspace dependencies
- Student dialogs
- AI question generation
- Student interface
- Shared package
- Student rewards
- Integrity reports
- Version two design
- Shared utilities
- AI tests
- Question validation
- Editor chips
- Assignment tests
- Vite plugins
- Workspace scripts
- Test client
- Worker deployment
- Local backend
- Sphere exam
- Version two tests
- Frontend scripts
- Exam sections
- Answer explanations
- Exam blueprint
- React runtime

## God Nodes (most connected - your core abstractions)
1. `Button()` - 71 edges
2. `cx()` - 64 edges
3. `Card()` - 59 edges
4. `react` - 47 edges
5. `Async()` - 46 edges
6. `@phosphor-icons/react` - 40 edges
7. `useToast()` - 40 edges
8. `FormErrors()` - 37 edges
9. `num()` - 36 edges
10. `@tanstack/react-query` - 36 edges

## Surprising Connections (you probably didn't know these)
- `Đáp án Word mã 101` --semantically_similar_to--> `Lời giải PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/dap_an_65506ce8.md → exams/phuong-trinh-mat-cau_out/dap_an.pdf
- `Đề Word mã 101` --semantically_similar_to--> `Đề PDF mã 101`  [INFERRED] [semantically similar]
  graphify-out/converted/de_101_23cf30a6.md → exams/phuong-trinh-mat-cau_out/de_101.pdf
- `Buổi học — `/api/sessions`` --references--> `SessionInput`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `mathlive` --conceptually_related_to--> `Trình soạn trực quan`  [INFERRED]
  frontend/package.json → docs/CAU-TRUC.md
- `Học sinh `/s`` --references--> `encouragement()`  [INFERRED]
  docs/UI.md → shared/src/rewards.ts

## Import Cycles
- None detected.

## Communities (65 total, 7 thin omitted)

### Community 0 - "Results and cards"
Cohesion: 0.05
Nodes (128): AppShell(), link(), NavItem, ResultBadge(), STATUS_TONE, StatusChip(), TopicBars(), TypeBars() (+120 more)

### Community 1 - "Question rendering"
Cohesion: 0.07
Nodes (45): SnapItem, GenerateRequest, PickedQuestion, AnswerKey(), optionCols(), PrintQuestion(), Props, SECTIONS (+37 more)

### Community 2 - "Chart formatting"
Cohesion: 0.09
Nodes (30): ChartBox(), ChartTable, EmptyChart(), FILL, ratioColor(), scoreColor(), STROKE, Tip (+22 more)

### Community 3 - "Session controls"
Cohesion: 0.12
Nodes (36): useToast(), Button(), Field(), FormErrors(), TextArea(), TextInput(), SourceDialog(), homeFor() (+28 more)

### Community 4 - "Statistics and tuition"
Cohesion: 0.12
Nodes (34): rows(), strOrNull(), notFound(), assertNotCancelled(), loadAttempt(), monthParam(), salaryRoutes, settingsBody() (+26 more)

### Community 5 - "System design"
Cohesion: 0.06
Nodes (39): Hono và D1, Gợi ý câu hỏi, Hợp đồng API, In đề sau khi giao, Tạm dừng và tiếp tục, Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn), Chạy trên máy, Cài đặt và triển khai (+31 more)

### Community 6 - "Authentication limits"
Cohesion: 0.10
Nodes (35): conflict(), HttpError, rateLimited(), safeEqual(), unauthenticated(), assertAllowed(), assertIpAllowed(), assertUserAllowed() (+27 more)

### Community 7 - "Question list"
Cohesion: 0.11
Nodes (23): Ctx, ToastApi, ToastItem, ToastProvider(), BtnProps, CARD_SHADOW, Variant, VARIANTS (+15 more)

### Community 8 - "Homework assignment"
Cohesion: 0.16
Nodes (25): FilterChip(), Select(), AssignFields(), AssignOptions, CheckRow(), defaultAssignOptions(), dueError(), DueField() (+17 more)

### Community 9 - "TypeScript settings"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 10 - "Question editing"
Cohesion: 0.12
Nodes (17): ConfirmDialog(), blankForm(), toFormState(), Props, QuestionEditDialog(), Mode, QuestionForm(), QuestionFormApi (+9 more)

### Community 11 - "Worker middleware"
Cohesion: 0.16
Nodes (19): app, AppEnv, AuthUser, Bindings, forbidden(), SessionPayload, assertCanViewStudent(), requireRole() (+11 more)

### Community 12 - "Exam structure"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 13 - "Database schema"
Cohesion: 0.12
Nodes (25): assignments, attempts, exam_questions, exams, idx_ps_student, idx_q_list, idx_q_topic, idx_users_role (+17 more)

### Community 14 - "API client"
Cohesion: 0.09
Nodes (24): Khích lệ — `/api/praises`, `/api/progress`, AiGenerateInput, ApiError, AppSettings, AssignInput, AutoSheetInput, CreateUserInput, DEFAULT_ERROR (+16 more)

### Community 15 - "Rich text editing"
Cohesion: 0.20
Nodes (25): ensureCaretSpots(), fromDom(), isChip(), isTail(), offsetOf(), walk(), placeCaret(), walk() (+17 more)

### Community 16 - "Exam administration"
Cohesion: 0.15
Nodes (21): num(), badRequest(), readJson(), str(), parseRequest(), parseDue(), readAnswers(), checkNewPassword() (+13 more)

### Community 17 - "Database queries"
Cohesion: 0.17
Nodes (21): chunk(), groupBy(), multiInsert(), Row, rowToParent(), rowToStudent(), rowToUser(), questionRows() (+13 more)

### Community 18 - "Exam runner"
Cohesion: 0.15
Nodes (18): McqInput(), TfInput(), useNow(), AnswerInput(), DoExam(), Draft, DRAFT_KEY(), readDraft() (+10 more)

### Community 19 - "Exam types"
Cohesion: 0.10
Nodes (21): ApiError, CHOICES, Exam, ExamQuestionRef, ExamSummary, FeeReport, FeeReportAssignment, FeeReportSession (+13 more)

### Community 20 - "Question service"
Cohesion: 0.16
Nodes (17): parsePaging(), validation(), newId(), parseInput(), parseInput(), questionRoutes, assertStudent(), loadSession() (+9 more)

### Community 21 - "LaTeX parsing"
Cohesion: 0.15
Nodes (19): 4. Component chính (thư mục `src/components`), findClose(), findCommand(), mergeText(), normalizeTikz(), ParsedQuestion, ParseError, parseOne() (+11 more)

### Community 22 - "Rich text conversion"
Cohesion: 0.16
Nodes (19): TIKZ_RE, environmentEnd(), ESCAPES, escapeText(), isBlock(), MARK_COMMANDS, Marks, markText() (+11 more)

### Community 23 - "Frontend libraries"
Cohesion: 0.11
Nodes (19): dependencies, canvas-confetti@^1.9.3, dompurify@^3.3.0, @fontsource/be-vietnam-pro@^5.2.0, katex@^0.19.1, mathlive@^0.111.4, modern-screenshot@^4.7.0, motion@^12.0.0 (+11 more)

### Community 24 - "Question import"
Cohesion: 0.16
Nodes (15): EXAMPLE, ImportPage(), renderAll(), Mode, QuestionEditDialog, round2(), sourcesOf(), NewWay() (+7 more)

### Community 25 - "Assignment attempts"
Cohesion: 0.26
Nodes (15): nowIso(), parseJson(), assignmentRoutes, STATUSES, attemptRoutes, ATTEMPT_SELECT, buildResult(), buildStart() (+7 more)

### Community 26 - "Attempt API"
Cohesion: 0.11
Nodes (17): Buổi học — `/api/sessions`, Câu hỏi — `/api/questions` (chỉ gia sư), Giao bài — `/api/assignments`, Hợp đồng API (v1), Làm bài — `/api/attempts`, Lương / học phí — `/api/salary`, Người dùng — `/api/users` (chỉ gia sư), Quy ước chung (+9 more)

### Community 27 - "Answer grading"
Cohesion: 0.19
Nodes (16): mergeAnswers(), DEFAULT_POINTS, gradeExam(), GradeItem, gradeQuestion(), GradeSummary, normalizeShort(), round2() (+8 more)

### Community 28 - "API tests"
Cohesion: 0.14
Nodes (8): ids, login(), mcqInput, month, shortInput, tfInput, FakeD1, createEnv()

### Community 29 - "Frontend tooling"
Cohesion: 0.17
Nodes (15): devDependencies, tailwindcss@^4.1.0, @types/canvas-confetti@^1.9.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, vite@^8.4.0, name, private (+7 more)

### Community 30 - "Exam safeguards"
Cohesion: 0.21
Nodes (13): clearGuard(), GuardWarning, isEditable(), isLeave(), KEY(), load(), newEventId(), persist() (+5 more)

### Community 31 - "Backend dependencies"
Cohesion: 0.16
Nodes (14): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, @toan12/shared, name (+6 more)

### Community 32 - "D1 test doubles"
Cohesion: 0.19
Nodes (6): FakeStatement, isRead(), Meta, meta(), norm(), Result

### Community 33 - "SQLite types"
Cohesion: 0.13
Nodes (5): ImportMeta, node:sqlite, DatabaseSync, RunResult, StatementSync

### Community 34 - "Exam builder"
Cohesion: 0.21
Nodes (10): Pagination(), useDebounced(), Builder(), spread(), ExamBuilder(), Item, QuestionEditDialog, round2() (+2 more)

### Community 35 - "YAML conversion"
Cohesion: 0.21
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 36 - "Formula dialog"
Cohesion: 0.22
Nodes (12): rovingKeys(), Segmented(), FormulaDialog(), FormulaValue, Inner(), insert(), loadMathLive(), PALETTE (+4 more)

### Community 37 - "Exam file tests"
Cohesion: 0.15
Nodes (7): args, base, { exam, questions }, input, username, dir, files

### Community 38 - "Workspace dependencies"
Cohesion: 0.20
Nodes (10): devDependencies, typescript@~5.9.3, vitest@^4.0.0, name, private, type, version, workspaces (+2 more)

### Community 39 - "Student dialogs"
Cohesion: 0.35
Nodes (9): Dialog(), IconButton(), PasswordField(), Person, PersonDialog(), randomPassword(), ResetDialog(), suggestUsername() (+1 more)

### Community 40 - "AI question generation"
Cohesion: 0.25
Nodes (9): buildPrompt(), call(), DEFAULT_MODEL, extractText(), generateQuestions(), MAX_PER_CALL, RawQuestion, SCHEMA (+1 more)

### Community 41 - "Student interface"
Cohesion: 0.18
Nodes (10): 1. Nền tảng, 2. Màu, chữ, hình khối, 3. Bố cục, 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6. Trang, 7. Hiệu năng, Chung, Học sinh `/s` (+2 more)

### Community 42 - "Shared package"
Cohesion: 0.18
Nodes (10): exports, main, name, private, scripts, test, typecheck, type (+2 more)

### Community 43 - "Student rewards"
Cohesion: 0.29
Nodes (9): BadgeDef, BADGES, computeRewards(), isOnTime(), levelFromXp(), RewardState, SubmissionFact, xpFor() (+1 more)

### Community 44 - "Integrity reports"
Cohesion: 0.22
Nodes (9): buildReport(), KINDS, loadReport(), MAX_PER_ATTEMPT, MAX_PER_REQUEST, sanitizeEvents(), upsertStatement(), INTEGRITY_LABELS (+1 more)

### Community 45 - "Version two design"
Cohesion: 0.20
Nodes (9): 1. Phạm vi, 2. Phi chức năng (giả định), 3. Dữ liệu (migration 0004), 4. API mới, 6. Quyết định (ADR ngắn), 7. Rủi ro, 8. Lộ trình, Skill đã dùng (+1 more)

### Community 46 - "Shared utilities"
Cohesion: 0.31
Nodes (7): Gia sư `/t`, analyze(), parseExTest(), toExTest(), matchesSearch(), searchNormalize(), toFtsQuery()

### Community 47 - "AI tests"
Cohesion: 0.25
Nodes (6): good, reqBase, collectKeys(), migrationFiles, Res, SETUP_TOKEN

### Community 48 - "Question validation"
Cohesion: 0.28
Nodes (7): 5. Kiến trúc, submit(), isValidShortAnswer(), isDate(), LIMITS, validateQuestion(), validateSession()

### Community 49 - "Editor chips"
Cohesion: 0.31
Nodes (8): chipData, chipHtml(), ChipNode, makeChip(), Snapshot, TIKZ_SAMPLE, toDom(), RichNode

### Community 51 - "Vite plugins"
Cohesion: 0.25
Nodes (5): @tailwindcss/vite@^4.1.0, @vitejs/plugin-react@^5.0.0, devNoCsp(), @tailwindcss/vite, @vitejs/plugin-react

### Community 52 - "Workspace scripts"
Cohesion: 0.25
Nodes (8): scripts, build, db:migrate:local, deploy, dev:api, dev:web, test, typecheck

### Community 54 - "Worker deployment"
Cohesion: 0.33
Nodes (6): scripts, db:migrate:local, deploy, dev, test, typecheck

### Community 55 - "Local backend"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 56 - "Sphere exam"
Cohesion: 0.47
Nodes (6): Bài tập mặt cầu 30 câu, Lời giải PDF mã 101, Đề PDF mã 101, Đáp án Word mã 101, Đề Word mã 101, Ma trận mặt cầu 22 câu

### Community 57 - "Version two tests"
Cohesion: 0.40
Nodes (3): ids, month, today

### Community 58 - "Frontend scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

### Community 59 - "Exam sections"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

## Knowledge Gaps
- **2 isolated node(s):** `Bài tập mặt cầu 30 câu`, `Phiếu học tập`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 375 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `mathlive` connect `Formula dialog` to `System design`, `Frontend libraries`, `Frontend tooling`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `Bài tập mặt cầu 30 câu`, `Phiếu học tập` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Results and cards` be split into smaller, more focused modules?**
  _Cohesion score 0.050620347394540945 - nodes in this community are weakly interconnected._
- **Why does `Đặc tả giao diện` connect `System design` to `Formula dialog`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `Question rendering` be split into smaller, more focused modules?**
  _Cohesion score 0.07239819004524888 - nodes in this community are weakly interconnected._
- **Why does `RichEditor()` connect `Rich text editing` to `Results and cards`, `Session controls`, `Question editing`, `Rich text conversion`, `Formula dialog`, `Editor chips`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `Chart formatting` be split into smaller, more focused modules?**
  _Cohesion score 0.09013605442176871 - nodes in this community are weakly interconnected._
