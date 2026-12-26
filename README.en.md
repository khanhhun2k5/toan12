<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="Maths 12 with your tutor logo">
</p>

<h1 align="center">Maths 12 with your tutor</h1>

<p align="center"><a href="README.md">Tiếng Việt</a> | <b>English</b></p>

<p align="center">
  A tutoring website for Vietnamese grade 12 maths: one tutor, their students and the parents.<br>
  Create exams, mark them automatically, find weak topics, record sessions, track fees and report to parents in one place.<br>
  Free, open source, and hosted on your own Cloudflare account.
</p>

<p align="center">
  <a href="https://toan12-demo.toan12-backend.workers.dev"><b>Try the demo</b></a> |
  <a href="#quick-start">Quick start</a> |
  <a href="#highlights">Highlights</a> |
  <a href="#features">Features</a> |
  <a href="#screenshots">Screenshots</a> |
  <a href="#architecture">Architecture</a> |
  <a href="#deployment">Deployment</a> |
  <a href="#documentation">Documentation</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-1f5fd6?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.9-1f5fd6?logo=typescript&logoColor=white" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-1f5fd6?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Hono-4-14264f?logo=hono&logoColor=white" alt="Hono 4">
  <img src="https://img.shields.io/badge/Cloudflare-Workers_+_D1-14264f?logo=cloudflare&logoColor=white" alt="Cloudflare Workers and D1">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-14743f" alt="MIT license"></a>
</p>

<img src="docs/images/en/results.webp" alt="Results page: score per assignment, points lost by topic, question types and difficulty, study rhythm">

## Highlights

A tutor who works alone often juggles several tools: one for exams, a notebook for sessions, a spreadsheet for fees, and messages to parents. This website puts them in one place and connects the data. Submitted work shows which topic is weak, the weak topic leads to the next practice exam, and everything feeds the monthly parent report.

- **New exams right away, with no AI cost.** 179 question templates across 28 topics from grades 10 to 12 and extension units. Numbers are random; answers and solutions are computed by formula. One button builds a 22-question mock exam.
- **See where points are lost.** Lost points by topic, question type and difficulty, with a button that opens a practice exam on the weak part.
- **Spot students who need attention.** The home page flags overdue work, falling scores, averages below 5 and students who have gone quiet.
- **Proper maths typesetting.** Reads `ex_test` LaTeX and TikZ figures, has a visual formula editor, and prints to A4 with 6 text fonts and 5 maths fonts.
- **Fees and reports in a few clicks.** Fees follow the sessions taught. The monthly report exports as an image or PDF with a payment QR code.
- **You own the data.** Open source under the MIT license, running on your own Cloudflare account. A single tutor's workload fits in the free plan.

**A good fit for:** a tutor teaching Vietnamese upper secondary maths alone, one to one or in small groups. **Not yet a fit for:** centres with several teachers, because each installation has one tutor.

## Features

| Tutor | Student | Parent |
|---|---|---|
| Quick exam: generate new questions or use the bank, swap any question, assign | Scroll the whole exam or view one question at a time, with autosave and optional pausing | Their child's results |
| Question bank with `ex_test` import and full export to a `.tex` file | Score, answers and solutions right after submitting | Assigned and overdue work |
| Weekly schedule; add and edit sessions right beside the calendar, with worksheets | See which topic loses the most points | Schedule and comments for each session |
| Present questions in class with a timer, and show or hide answers and solutions | XP, 149 achievements and praise from the tutor | Monthly fees |
| 12-month fee overview, debt from earlier months, and a fee message ready to copy | | Print their child's exams |
| Search students, exams, assignments, sessions and questions with Ctrl K | | |

### Exams and marking

- **The three question types of the Vietnamese graduation exam, marked automatically:** multiple choice, true/false, and four-box short answer. True/false questions give partial credit: 1, 2, 3 or 4 correct statements earn 10%, 25%, 50% or 100% of the points.
- **Question generator without AI:** 104 problem types with 179 templates. Choose the topic, problem type, difficulty and number of questions.
- **AI if you want it:** generate questions with Google Gemini, or copy a ready-made prompt into ChatGPT, Gemini or Claude and paste the result into the LaTeX import page. The tutor always reviews questions before saving. See [exam prompts](docs/PROMPT-SINH-DE.md) (in Vietnamese).
- **Fast assigning:** set a due date in one click, such as "Before next session", and get a warning if a student already has the exam.

### Checking real understanding

- **Exam monitoring:** the tutor sees when a student switches tabs, opens another app or copies the exam. Students are told in advance.
- **Oral follow-up:** at the start of the next session, the tutor picks a question the student got right and asks them to explain it.

### Result analysis

- Scores with trend and target, score distribution, on-time rate and weekly study rhythm.
- Filter by period, assignment type and topic. Students, parents and the tutor see the same figures.

### Ease of use

- **Fits one screen:** on a computer most pages need no scrolling, except when taking or reviewing an exam and in the parent report. Phones have their own layout.
- **Hard to lose work:** undo while building an exam, a prompt before leaving unsaved changes, and a warning about duplicate sessions.
- **Two languages, two themes:** Vietnamese and English, light and dark. Question content stays in Vietnamese.

## Screenshots

All names and figures are sample data.

| Tutor home page | Quick exam |
|---|---|
| ![Tutor home page](docs/images/en/tutor-home.webp) | ![Quick exam](docs/images/en/quick-exam.webp) |
| **Sessions** | **Taking an exam** |
| ![Sessions](docs/images/en/sessions.webp) | ![Taking an exam](docs/images/en/taking-exam.webp) |
| **Fees** | **Monthly parent report** |
| ![Fees](docs/images/en/fees.webp) | ![Monthly parent report](docs/images/en/report.webp) |
| **Student achievements** | **Prompts for AI tools** |
| ![Student achievements](docs/images/en/achievements.webp) | ![Prompts for AI tools](docs/images/en/ai-prompt.webp) |

## Online demo

Open the **[demo](https://toan12-demo.toan12-backend.workers.dev)**, press **EN** for English, and choose the tutor, student or parent role. No account is needed. Your changes stay in your browser: the demo runs the whole backend on SQLite inside the page and calls no server. Open two tabs with two roles to see a student's submission appear on the tutor's side.

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone https://github.com/khanhhun2k5/toan12.git
cd toan12
npm install
npm run demo
```

Open http://localhost:8788 and press **EN** for English. The first run takes a few minutes to create sample data. Every account uses the password `matkhau123`:

| Role | Username |
|---|---|
| Tutor | `giasu` |
| Student | `hoaian`, `quocbinh`, `minhchi`, `tiendung` |
| Parent | `phuhuynh` |

These accounts exist only on your computer, not on the live website.

<details>
<summary><b>Run for development</b></summary>

```bash
cp backend/.dev.vars.example backend/.dev.vars   # set JWT_SECRET and SETUP_TOKEN
npm run db:migrate:local
npm run build       # creates frontend/dist, which the Worker needs
npm run dev:api     # terminal 1: http://127.0.0.1:8787
npm run dev:web     # terminal 2: http://localhost:5173
```

Open http://localhost:5173/setup and enter `SETUP_TOKEN` to create the tutor account.

</details>

| Command | What it does |
|---|---|
| `npm test` | Run all `shared` and `backend` tests |
| `npm run typecheck` | Check TypeScript types in all three packages |
| `npm run build` | Build the website into `frontend/dist` |
| `npm run demo -- --reset` | Recreate the sample data from scratch |
| `npm run deploy` | Build, update the database and deploy to Cloudflare |
| `npm run deploy:demo` | Deploy the public demo to its own Worker, with no database |

## Architecture

One Cloudflare Worker serves both the website and the API; data lives in one D1 database. A single tutor's workload fits in Cloudflare's free plan.

```mermaid
flowchart LR
  A["Browser<br/>React, KaTeX"] -->|"/"| B["Static files<br/>frontend/dist"]
  A -->|"/api"| C["Worker<br/>Hono"]
  C --> D[("D1<br/>SQLite")]
  C -.->|optional| E["Google Gemini"]
  S["shared<br/>marking, analysis, LaTeX"] --- A
  S --- C
```

```
toan12/
├─ frontend/     React, Vite, Tailwind CSS
├─ backend/      Worker (Hono), D1 migrations
├─ shared/       Marking rules, result analysis, LaTeX parsing, translations; used on both sides
├─ exams/        Ready-made exams
├─ demo/         Public demo configuration
├─ scripts/      Sample data, exam loading, print font preparation
├─ docs/         Documentation
└─ graphify-out/ Knowledge graph of the source code
```

**Translations:** the Vietnamese sentence in the code is the key, for example `t('Lưu đề')`. English lives in [`shared/src/locales/en.ts`](shared/src/locales/en.ts), and a test fails if any sentence has no translation.

**Security:** passwords are hashed with PBKDF2-SHA256 (100,000 iterations), sessions use an HttpOnly cookie, and there is CSRF protection and a 15-minute lock after 5 failed logins. Answers are not sent to the browser while a student is taking an exam.

## Deployment

`backend/wrangler.jsonc` points to the author's database. Create your own and replace `database_id` first:

```bash
npx wrangler login
npx wrangler d1 create toan12       # copy database_id into backend/wrangler.jsonc
cd backend
npx wrangler secret put JWT_SECRET  # random string of at least 32 characters
npx wrangler secret put SETUP_TOKEN
cd ..
npm run deploy
```

For backups, enabling AI and loading ready-made exams, see [Setup and deployment](docs/CAI-DAT.md).

## Documentation

These documents are in Vietnamese.

| Document | Contents |
|---|---|
| [Setup and deployment](docs/CAI-DAT.md) | Running locally, deploying, backups, enabling AI |
| [Exam prompts](docs/PROMPT-SINH-DE.md) | Prompts for generating a whole exam or one question with AI |
| [API](docs/API.md) | Endpoints, access rights, error codes |
| [Interface](docs/UI.md) | Colours, type, layout, components |
| [Architecture](docs/KIEN-TRUC.md) | Free plan limits and optimisation |
| [Project structure](docs/CAU-TRUC.md) | Folder layout and planned changes |
| [Design](docs/THIET-KE.md) and [Design v2](docs/THIET-KE-V2.md) | Requirements and design decisions |
| [Source code graph](graphify-out/GRAPH_REPORT.md) | Graphify report; download `graphify-out/graph.html` for the interactive version |

## Open source used

[React](https://github.com/react/react), [Vite](https://github.com/vitejs/vite), [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [Hono](https://github.com/honojs/hono), [TanStack Query](https://github.com/TanStack/query), [KaTeX](https://github.com/KaTeX/KaTeX), [Temml](https://github.com/ronkok/Temml), [MathLive](https://github.com/arnog/mathlive), [Tabler Icons](https://github.com/tabler/tabler-icons), [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), [STIX Two](https://github.com/stipub/stixfonts). The login page takes its presentation from Stripe and [Dub](https://github.com/dubinc/dub).

## License

Released under the [MIT license](LICENSE): free to use, change and share, including commercially, as long as the copyright notice is kept. The print fonts have [their own licenses](frontend/src/assets/print-fonts/README.md).
