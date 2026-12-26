<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="Maths 12 with your tutor logo">
</p>

<h1 align="center">Maths 12 with your tutor</h1>

<p align="center"><a href="README.md">Tiếng Việt</a> | <b>English</b></p>

<p align="center">
  A tutoring website for Vietnamese grade 12 maths: one tutor, their students and the parents.<br>
  Create exams, mark them automatically, and track results and fees in one place.
</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> |
  <a href="#features">Features</a> |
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

## Features

| Tutor | Student | Parent |
|---|---|---|
| LaTeX question bank, TikZ figures, import from `ex_test` | Scroll the whole exam or view one question at a time, with autosave and optional pausing | Their child's results |
| Quick exam: generate new questions or use the bank, swap any question, assign | Score, answers and solutions right after submitting | Assigned and overdue work |
| Present in class; print to A4 or PDF with 6 text fonts and 5 maths fonts to choose from | See which topic loses the most points | Schedule and comments for each session |
| Weekly schedule; add and edit sessions right beside the calendar, with worksheets | XP, 149 achievements and praise from the tutor | Monthly fees |
| 12-month fee overview; monthly parent report (image or PDF) with a payment QR code and a choice of fonts | | Print their child's exams |
| Search students, exams, assignments, sessions and questions from the title bar (Ctrl K) | | |

**Three question types, marked automatically:** multiple choice, true/false, and four-box short answer, as in the Vietnamese graduation exam.

**Exam monitoring:** the tutor sees when a student switches tabs, opens another app or copies the exam.

**Free question generator, no AI needed:** 28 topics from grades 10 to 12 and extension units, 104 problem types, 179 question templates. Numbers are random; answers and solutions are computed by formula. One button builds a 22-question mock exam.

**AI question generation (optional):** uses Google Gemini. The tutor always reviews questions before saving.

**Prompts for other AI tools:** build a prompt for ChatGPT, Gemini or Claude that produces a whole exam or one question, then paste the result into the LaTeX import page. See [exam prompts](docs/PROMPT-SINH-DE.md) (in Vietnamese).

**Two languages:** the interface is in Vietnamese and English; switch with the EN/VI button at the top. Question content stays in Vietnamese.

**Fits one screen:** on a computer most pages need no scrolling, except when taking or reviewing an exam and in the parent report. Phones have their own layout. Light and dark themes are included.

## Screenshots

All names and figures are sample data.

| Quick exam | Taking an exam |
|---|---|
| ![Quick exam](docs/images/en/quick-exam.webp) | ![Taking an exam](docs/images/en/taking-exam.webp) |
| **Sessions** | **Prompts for AI tools** |
| ![Sessions](docs/images/en/sessions.webp) | ![Prompts for AI tools](docs/images/en/ai-prompt.webp) |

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
├─ scripts/      Demo, exam loading, print font preparation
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
