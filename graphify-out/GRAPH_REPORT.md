# Graph Report - Gia sư  (2026-11-27)

## Corpus Check
- 124 files · ~77,829 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .tex 4, (none) 2, .example 1)

## Summary
- 994 nodes · 3179 edges · 37 communities (34 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 43 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- ui.tsx
- MathText.tsx
- format.ts
- api.test.ts
- app.ts
- routes/auth.ts
- compilerOptions
- types.ts
- api.ts
- latex.ts
- frontend/package.json
- shared/src/index.ts
- Thiết kế hệ thống — Website học Toán 12 cùng gia sư
- exams.ts
- backend/package.json
- services/attempts.ts
- package.json
- grading.ts
- exam
- validate.ts
- env.d.ts
- integrity.ts
- DoExam.tsx
- shared/package.json
- Đặc tả giao diện (frontend)
- examGuard.ts
- routes/attempts.ts
- rewards.ts
- db.ts
- Backend — Worker (Hono) + D1
- yaml_to_web.py
- services/questions.ts
- sessions.ts
- de_101_23cf30a6.md
- dap_an_65506ce8.md
- ma-tran-phuong-trinh-mat-cau_4ef954b7.md

## God Nodes (most connected - your core abstractions)
1. `cx()` - 58 edges
2. `Card()` - 51 edges
3. `Button()` - 47 edges
4. `Async()` - 45 edges
5. `react` - 36 edges
6. `PageHeader()` - 34 edges
7. `@phosphor-icons/react` - 34 edges
8. `useToast()` - 31 edges
9. `EmptyState()` - 31 edges
10. `ListSkeleton()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Làm bài — `/api/attempts`` --references--> `AttemptResult`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `Buổi học — `/api/sessions`` --references--> `SessionInput`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `Thống kê — `/api/stats`` --references--> `StudentStats`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `Gia sư `/t`` --references--> `renderTikz()`  [INFERRED]
  docs/UI.md → frontend/src/lib/tikz.ts
- `Câu hỏi — `/api/questions` (chỉ gia sư)` --references--> `toFtsQuery()`  [INFERRED]
  docs/API.md → shared/src/search.ts

## Import Cycles
- None detected.

## Communities (37 total, 3 thin omitted)

### Community 0 - "ui.tsx"
Cohesion: 0.05
Nodes (157): AppShell(), NavItem, ResultBadge(), STATUS_TONE, StatusChip(), ConfirmDialog(), Dialog(), AssignmentRow() (+149 more)

### Community 1 - "MathText.tsx"
Cohesion: 0.12
Nodes (26): clean(), ShortInput(), TfValue, cache, escapeHtml(), ListState, MathTextImpl(), mathToHtml() (+18 more)

### Community 2 - "format.ts"
Cohesion: 0.08
Nodes (59): ChartBox(), ChartTable, EmptyChart(), FILL, ratioColor(), scoreColor(), STROKE, Tip (+51 more)

### Community 3 - "api.test.ts"
Cohesion: 0.06
Nodes (21): app, Bindings, ids, login(), mcqInput, month, shortInput, tfInput (+13 more)

### Community 4 - "app.ts"
Cohesion: 0.13
Nodes (27): AppEnv, AuthUser, nowIso(), forbidden(), clearSession(), COOKIE_NAME, issueSession(), readSession() (+19 more)

### Community 5 - "routes/auth.ts"
Cohesion: 0.13
Nodes (30): badRequest(), conflict(), HttpError, parsePaging(), rateLimited(), readJson(), safeEqual(), str() (+22 more)

### Community 6 - "compilerOptions"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 7 - "types.ts"
Cohesion: 0.06
Nodes (36): Buổi học — `/api/sessions`, Giao bài — `/api/assignments`, Hợp đồng API (v1), Khích lệ — `/api/praises`, `/api/progress`, Lương / học phí — `/api/salary`, Người dùng — `/api/users` (chỉ gia sư), Quy ước chung, Thống kê — `/api/stats` (+28 more)

### Community 8 - "api.ts"
Cohesion: 0.06
Nodes (16): ApiError, AssignInput, CreateUserInput, DEFAULT_ERROR, del(), get(), Method, Opts (+8 more)

### Community 9 - "latex.ts"
Cohesion: 0.15
Nodes (22): 4. Component chính (thư mục `src/components`), Gia sư `/t`, collectTikz(), findClose(), findCommand(), mergeText(), normalizeTikz(), ParseError (+14 more)

### Community 10 - "frontend/package.json"
Cohesion: 0.06
Nodes (43): dependencies, canvas-confetti@^1.9.3, dompurify@^3.3.0, @fontsource/be-vietnam-pro@^5.2.0, katex@^0.16.25, motion@^12.0.0, @phosphor-icons/react@^2.1.10, react@^19.2.0 (+35 more)

### Community 11 - "shared/src/index.ts"
Cohesion: 0.13
Nodes (21): studentScope(), assignmentRoutes, STATUSES, monthParam(), listAssignments(), ListOptions, rowToAssignment(), computeStatus() (+13 more)

### Community 12 - "Thiết kế hệ thống — Website học Toán 12 cùng gia sư"
Cohesion: 0.09
Nodes (19): 1. Phạm vi, 2. Phi chức năng, 3. Kiến trúc, 4. Quyết định quan trọng (ADR), 5. Bảo mật, 6. Rủi ro & mở rộng, 7. Skill đã dùng, ADR-1: Cloudflare Workers + D1 thay vì Supabase / Firebase (+11 more)

### Community 13 - "exams.ts"
Cohesion: 0.26
Nodes (12): chunk(), multiInsert(), num(), assertQuestionsExist(), examRoutes, loadExam(), parseInput(), questionRows() (+4 more)

### Community 14 - "backend/package.json"
Cohesion: 0.12
Nodes (19): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, @toan12/shared, name (+11 more)

### Community 15 - "services/attempts.ts"
Cohesion: 0.17
Nodes (7): parseJson(), buildResult(), buildStart(), mergeAnswers(), parseSnapshot(), submittedAtOf(), toStudentQuestion()

### Community 16 - "package.json"
Cohesion: 0.06
Nodes (25): devDependencies, typescript@~5.9.3, vitest@^4.0.0, name, private, scripts, build, db:migrate:local (+17 more)

### Community 17 - "grading.ts"
Cohesion: 0.15
Nodes (19): Làm bài — `/api/attempts`, DEFAULT_POINTS, emptyAnswer(), gradeExam(), GradeItem, gradeQuestion(), GradeSummary, normalizeShort() (+11 more)

### Community 18 - "exam"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 19 - "validate.ts"
Cohesion: 0.31
Nodes (8): Câu hỏi — `/api/questions` (chỉ gia sư), isValidShortAnswer(), ParsedQuestion, isDate(), QuestionInput, LIMITS, validateQuestion(), validateSession()

### Community 20 - "env.d.ts"
Cohesion: 0.13
Nodes (5): ImportMeta, node:sqlite, DatabaseSync, RunResult, StatementSync

### Community 21 - "integrity.ts"
Cohesion: 0.20
Nodes (5): KINDS, MAX_PER_ATTEMPT, MAX_PER_REQUEST, sanitizeEvents(), upsertStatement()

### Community 22 - "DoExam.tsx"
Cohesion: 0.18
Nodes (15): McqInput(), TfInput(), fmtClock(), useNow(), AnswerInput(), DoExam(), Draft, DRAFT_KEY() (+7 more)

### Community 23 - "shared/package.json"
Cohesion: 0.18
Nodes (10): exports, main, name, private, scripts, test, typecheck, type (+2 more)

### Community 24 - "Đặc tả giao diện (frontend)"
Cohesion: 0.18
Nodes (11): 1. Nền tảng, 2. Màu, chữ, hình khối, 3. Bố cục, 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6. Trang, 7. Hiệu năng, Chung, Học sinh `/s` (+3 more)

### Community 25 - "examGuard.ts"
Cohesion: 0.33
Nodes (10): clearGuard(), GuardWarning, isEditable(), isLeave(), KEY(), load(), newEventId(), persist() (+2 more)

### Community 26 - "routes/attempts.ts"
Cohesion: 0.22
Nodes (8): notFound(), assertNotCancelled(), attemptRoutes, loadAttempt(), ATTEMPT_SELECT, buildReport(), loadReport(), factFromGrading()

### Community 27 - "rewards.ts"
Cohesion: 0.29
Nodes (11): BadgeDef, BADGES, computeRewards(), isOnTime(), levelFromXp(), RewardState, SubmissionFact, xpFor() (+3 more)

### Community 28 - "db.ts"
Cohesion: 0.23
Nodes (17): groupBy(), Row, rowToParent(), rowToStudent(), rowToUser(), strOrNull(), parentRoutes, loadFacts() (+9 more)

### Community 29 - "Backend — Worker (Hono) + D1"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 30 - "yaml_to_web.py"
Cohesion: 0.21
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 31 - "services/questions.ts"
Cohesion: 0.27
Nodes (9): buildPlain(), INSERT_COLS, insertValues(), Item, toPlainText(), matchesSearch(), searchNormalize(), toFtsQuery() (+1 more)

### Community 32 - "sessions.ts"
Cohesion: 0.42
Nodes (7): rows(), loadSession(), rowToSession(), sessionRoutes, buildSalaryMonth(), getFee(), monthRange()

### Community 35 - "de_101_23cf30a6.md"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Hợp đồng API (v1)` connect `types.ts` to `grading.ts`, `validate.ts`, `Thiết kế hệ thống — Website học Toán 12 cùng gia sư`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `ui.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05194361800712091 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `app.ts` to `sessions.ts`, `routes/auth.ts`, `shared/src/index.ts`, `exams.ts`, `backend/package.json`, `routes/attempts.ts`, `db.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `MathText.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11724137931034483 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `package.json` to `shared.test.ts`, `api.test.ts`, `routes/auth.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0807108478341355 - nodes in this community are weakly interconnected._
- **Should `api.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06462585034013606 - nodes in this community are weakly interconnected._