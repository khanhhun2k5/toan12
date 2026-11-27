# Graph Report - Gia sư  (2026-11-28)

## Corpus Check
- 138 files · ~91,525 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .tex 4, (none) 2, .example 1)

## Summary
- 1076 nodes · 3587 edges · 46 communities (43 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bfa004f5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ui.tsx
- Result.tsx
- format.ts
- api.test.ts
- routes/auth.ts
- shared/src/index.ts
- compilerOptions
- Hợp đồng API (v1)
- api.ts
- latex.ts
- dependencies
- db.ts
- Thiết kế hệ thống — Website học Toán 12 cùng gia sư
- shared/src/index.ts
- backend/package.json
- routes/attempts.ts
- seed-exam.mjs
- grading.ts
- exam
- shared.test.ts
- env.d.ts
- ipLimit.ts
- types.ts
- shared/package.json
- Đặc tả giao diện (frontend)
- examGuard.ts
- gemini.ts
- rewardFacts.ts
- db.ts
- Backend — Worker (Hono) + D1
- yaml_to_web.py
- devDependencies
- frontend/package.json
- d1.ts
- vitest
- de_101_23cf30a6.md
- dap_an_65506ce8.md
- ma-tran-phuong-trinh-mat-cau_4ef954b7.md
- v2.test.ts
- Thiết kế v2: bảo mật, AI sinh đề, phiếu buổi học, báo cáo học phí
- scripts
- Client
- MathText.tsx
- ApiError
- tikz.ts
- scripts

## God Nodes (most connected - your core abstractions)
1. `cx()` - 62 edges
2. `Button()` - 57 edges
3. `Card()` - 54 edges
4. `Async()` - 46 edges
5. `react` - 40 edges
6. `@phosphor-icons/react` - 38 edges
7. `useToast()` - 37 edges
8. `PageHeader()` - 34 edges
9. `num()` - 32 edges
10. `@tanstack/react-query` - 32 edges

## Surprising Connections (you probably didn't know these)
- `Thống kê — `/api/stats`` --references--> `StudentStats`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `Buổi học — `/api/sessions`` --references--> `SessionInput`  [INFERRED]
  docs/API.md → shared/src/types.ts
- `Gia sư `/t`` --references--> `renderTikz()`  [INFERRED]
  docs/UI.md → frontend/src/lib/tikz.ts
- `5. Kiến trúc` --references--> `validateQuestion()`  [INFERRED]
  docs/THIET-KE-V2.md → shared/src/validate.ts
- `Làm bài — `/api/attempts`` --references--> `computeRewards()`  [INFERRED]
  docs/API.md → shared/src/rewards.ts

## Import Cycles
- None detected.

## Communities (46 total, 3 thin omitted)

### Community 0 - "ui.tsx"
Cohesion: 0.06
Nodes (146): STATUS_TONE, StatusChip(), ConfirmDialog(), Dialog(), AssignmentRow(), SessionCard(), Stars(), StudentAssignments() (+138 more)

### Community 1 - "Result.tsx"
Cohesion: 0.05
Nodes (90): Học sinh `/s`, canvas-confetti@^1.9.3, AppShell(), NavItem, ResultBadge(), clean(), McqInput(), ShortInput() (+82 more)

### Community 2 - "format.ts"
Cohesion: 0.09
Nodes (37): ChartBox(), ChartTable, EmptyChart(), FILL, ratioColor(), scoreColor(), STROKE, Tip (+29 more)

### Community 3 - "api.test.ts"
Cohesion: 0.10
Nodes (16): app, Bindings, good, reqBase, ids, login(), mcqInput, month (+8 more)

### Community 4 - "routes/auth.ts"
Cohesion: 0.10
Nodes (37): nowIso(), badRequest(), conflict(), forbidden(), HttpError, parsePaging(), rateLimited(), readJson() (+29 more)

### Community 5 - "shared/src/index.ts"
Cohesion: 0.18
Nodes (20): AppEnv, AuthUser, clearSession(), COOKIE_NAME, issueSession(), readSession(), SESSION_SECONDS, SessionPayload (+12 more)

### Community 6 - "compilerOptions"
Cohesion: 0.06
Nodes (28): compilerOptions, lib, types, extends, include, compilerOptions, jsx, lib (+20 more)

### Community 7 - "Hợp đồng API (v1)"
Cohesion: 0.12
Nodes (15): Giao bài — `/api/assignments`, Hợp đồng API (v1), Khích lệ — `/api/praises`, `/api/progress`, Lương / học phí — `/api/salary`, Người dùng — `/api/users` (chỉ gia sư), Quy ước chung, Thống kê — `/api/stats`, v2 (2026-11-27) (+7 more)

### Community 8 - "api.ts"
Cohesion: 0.05
Nodes (13): AiGenerateInput, AppSettings, AssignInput, AutoSheetInput, CreateUserInput, DEFAULT_ERROR, Method, Opts (+5 more)

### Community 9 - "latex.ts"
Cohesion: 0.16
Nodes (21): 4. Component chính (thư mục `src/components`), Gia sư `/t`, collectTikz(), findClose(), findCommand(), mergeText(), normalizeTikz(), ParseError (+13 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, dompurify@^3.3.0, @fontsource/be-vietnam-pro@^5.2.0, katex@^0.19.1, @phosphor-icons/react@^2.1.10, react@^19.2.0, react-dom@^19.2.0, react-router@^7.9.0 (+7 more)

### Community 11 - "db.ts"
Cohesion: 0.14
Nodes (33): num(), rows(), strOrNull(), monthParam(), salaryRoutes, settingsBody(), settingsRoutes, listAssignments() (+25 more)

### Community 12 - "Thiết kế hệ thống — Website học Toán 12 cùng gia sư"
Cohesion: 0.09
Nodes (19): Bật AI sinh câu hỏi (Google Gemini, tuỳ chọn), Chạy trên máy, Cài đặt và triển khai, Đưa lên Cloudflare (miễn phí), Đề soạn sẵn (`exams/`), 1. Phạm vi, 2. Phi chức năng, 3. Kiến trúc (+11 more)

### Community 13 - "shared/src/index.ts"
Cohesion: 0.16
Nodes (17): chunk(), multiInsert(), Row, validation(), examRoutes, loadExam(), parseInput(), questionRows() (+9 more)

### Community 14 - "backend/package.json"
Cohesion: 0.12
Nodes (19): dependencies, hono@^4.13.22, @toan12/shared@*, devDependencies, @cloudflare/workers-types@^5.20261125.1, wrangler@^4.168.0, @toan12/shared, name (+11 more)

### Community 15 - "routes/attempts.ts"
Cohesion: 0.12
Nodes (25): parseJson(), notFound(), assertCanViewStudent(), studentScope(), assignmentRoutes, STATUSES, assertNotCancelled(), attemptRoutes (+17 more)

### Community 16 - "seed-exam.mjs"
Cohesion: 0.15
Nodes (7): args, base, { exam, questions }, input, username, dir, files

### Community 17 - "grading.ts"
Cohesion: 0.18
Nodes (18): Làm bài — `/api/attempts`, DEFAULT_POINTS, emptyAnswer(), gradeExam(), GradeItem, gradeQuestion(), GradeSummary, normalizeShort() (+10 more)

### Community 18 - "exam"
Cohesion: 0.07
Nodes (28): exam, duration, first_code, font_size, org, school, seed, shuffle_choices (+20 more)

### Community 19 - "shared.test.ts"
Cohesion: 0.17
Nodes (14): Câu hỏi — `/api/questions` (chỉ gia sư), 5. Kiến trúc, suggestUsername(), ParsedQuestion, isDate(), matchesSearch(), searchNormalize(), toFtsQuery() (+6 more)

### Community 20 - "env.d.ts"
Cohesion: 0.13
Nodes (5): ImportMeta, node:sqlite, DatabaseSync, RunResult, StatementSync

### Community 21 - "ipLimit.ts"
Cohesion: 0.24
Nodes (13): assertAllowed(), assertIpAllowed(), assertUserAllowed(), clientIp(), IP_WINDOW_MS, ipKey(), MAX_IP_FAILS, MAX_USER_FAILS (+5 more)

### Community 22 - "types.ts"
Cohesion: 0.08
Nodes (26): Buổi học — `/api/sessions`, AuthCtx, CHOICES, Exam, ExamQuestionRef, ExamSummary, FeeReport, FeeReportAssignment (+18 more)

### Community 23 - "shared/package.json"
Cohesion: 0.18
Nodes (10): exports, main, name, private, scripts, test, typecheck, type (+2 more)

### Community 24 - "Đặc tả giao diện (frontend)"
Cohesion: 0.20
Nodes (9): 1. Nền tảng, 2. Màu, chữ, hình khối, 3. Bố cục, 5. Biểu đồ (thư mục `src/components/charts`, SVG tự vẽ, không thư viện), 6. Trang, 7. Hiệu năng, Chung, Phụ huynh `/p` (+1 more)

### Community 25 - "examGuard.ts"
Cohesion: 0.28
Nodes (12): clearGuard(), GuardWarning, isEditable(), isLeave(), KEY(), load(), newEventId(), persist() (+4 more)

### Community 26 - "gemini.ts"
Cohesion: 0.22
Nodes (12): buildPrompt(), call(), DEFAULT_MODEL, extractText(), generateQuestions(), GenerateRequest, MAX_PER_CALL, RawQuestion (+4 more)

### Community 27 - "rewardFacts.ts"
Cohesion: 0.18
Nodes (18): SnapItem, factFromGrading(), loadFacts(), loadPraises(), loadProgress(), rowToPraise(), toProgress(), BadgeDef (+10 more)

### Community 28 - "db.ts"
Cohesion: 0.50
Nodes (7): groupBy(), rowToParent(), rowToStudent(), rowToUser(), byName(), loadUsers(), StudentInfo

### Community 29 - "Backend — Worker (Hono) + D1"
Cohesion: 0.33
Nodes (5): Backend — Worker (Hono) + D1, Chạy local, Ghi chú kiến trúc, Test, Tạo DB thật và triển khai

### Community 30 - "yaml_to_web.py"
Cohesion: 0.21
Nodes (4): convert(), main(), short_answer(), to_extest()

### Community 31 - "devDependencies"
Cohesion: 0.16
Nodes (11): devDependencies, tailwindcss@^4.1.0, @tailwindcss/vite@^4.1.0, @types/react@^19.2.0, vite@^8.4.0, @vitejs/plugin-react@^5.0.0, tailwindcss, @tailwindcss/vite (+3 more)

### Community 32 - "frontend/package.json"
Cohesion: 0.15
Nodes (12): modern-screenshot@^4.7.0, motion@^12.0.0, @types/canvas-confetti@^1.9.0, @types/react-dom@^19.2.0, name, private, type, version (+4 more)

### Community 33 - "d1.ts"
Cohesion: 0.17
Nodes (6): FakeStatement, isRead(), Meta, meta(), norm(), Result

### Community 34 - "vitest"
Cohesion: 0.20
Nodes (10): devDependencies, typescript@~5.9.3, vitest@^4.0.0, name, private, type, version, workspaces (+2 more)

### Community 35 - "de_101_23cf30a6.md"
Cohesion: 0.50
Nodes (3): PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn, PHẦN II. Câu trắc nghiệm đúng sai, PHẦN III. Câu trắc nghiệm trả lời ngắn

### Community 38 - "v2.test.ts"
Cohesion: 0.29
Nodes (3): ids, month, today

### Community 39 - "Thiết kế v2: bảo mật, AI sinh đề, phiếu buổi học, báo cáo học phí"
Cohesion: 0.20
Nodes (9): 1. Phạm vi, 2. Phi chức năng (giả định), 3. Dữ liệu (migration 0004), 4. API mới, 6. Quyết định (ADR ngắn), 7. Rủi ro, 8. Lộ trình, Skill đã dùng (+1 more)

### Community 40 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, db:migrate:local, deploy, dev:api, dev:web, test, typecheck

### Community 42 - "MathText.tsx"
Cohesion: 0.24
Nodes (12): cache, escapeHtml(), ListState, MathTextImpl(), mathToHtml(), Props, renderContent(), sanitizeSvg() (+4 more)

### Community 43 - "ApiError"
Cohesion: 0.25
Nodes (7): ApiError, del(), get(), patch(), post(), put(), request()

### Community 44 - "tikz.ts"
Cohesion: 0.53
Nodes (5): chain, ensureTikzFonts(), escapeForScript(), renderOne(), TikzError

### Community 45 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Result.tsx` to `frontend/package.json`, `ui.tsx`, `format.ts`, `dependencies`, `MathText.tsx`, `examGuard.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `ui.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05707643126997966 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `api.test.ts`, `routes/auth.ts`, `v2.test.ts`, `seed-exam.mjs`, `shared.test.ts`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Result.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05378240169282313 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `shared/src/index.ts` to `routes/auth.ts`, `db.ts`, `shared/src/index.ts`, `backend/package.json`, `routes/attempts.ts`, `ipLimit.ts`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08686868686868687 - nodes in this community are weakly interconnected._
- **Should `api.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10098522167487685 - nodes in this community are weakly interconnected._