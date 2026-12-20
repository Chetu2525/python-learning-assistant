# PyLearn AI (`python-learning-assistant`)

A beginner-friendly, interactive Python learning workspace built with **React 19**, **TypeScript**, **Vite 8**, and **Tailwind CSS v4**. It runs real Python code directly in the browser via **Pyodide (WebAssembly)** and optionally connects to a local **Ollama** model (`qwen2.5-coder:3b`) through a zero-dependency **Node.js** proxy for AI tutoring and code reviews—with an honest **Offline Helper Mode** fallback whenever Ollama is unavailable.

---

## Screens & Features

All 7 screens are implemented with hash-based routing and a responsive dark navy/violet/blue theme across desktop, tablet, and mobile:

| Screen | Route | What It Includes |
| :--- | :--- | :--- |
| **Dashboard** | `#/dashboard` | Welcome section, 4 live KPI cards (`Lessons Completed`, `Current Streak`, `Quiz Average`, `Track Mastery`), Continue Learning preview with syntax-highlighted Python snippet, 3-stage Learning Roadmap (`0/5`, `0/4`, `0/3`), and Recently Accessed Lessons. |
| **Python Learning** | `#/learn` | Track filter tabs (`All Tracks`, `Beginner`, `Intermediate`, `Advanced`), search input (title, description, tags), split reader loading the 5 preserved `knowledge/*.md` notes read-only with copyable `*_example.py` blocks, 7 planned syllabus topic previews, `Previous` / `Next` navigation, and completion toggle. |
| **Code Playground** | `#/playground` | Line-numbered, syntax-highlighted `main.py` editor (`Tab` inserts 4 spaces, `Shift+Tab` unindents, `Ctrl+Enter` / `Cmd+Enter` runs), 7 example programs, `Clear`, `Reset`, `Copy`, `Run Code` / `Stop`, isolated **Pyodide `v0.27.5`** Web Worker (`Python 3.12`), captured stdout/stderr, execution timer, 10-second timeout protection, clean tracebacks, and beginner-friendly hints for common exceptions. |
| **Practice & Quizzes** | `#/practice` | 7 Python topics × 4 beginner-friendly MCQs (**28 questions**) across Beginner (`Variables and Data Types`, `Operators`, `Conditional Statements`, `Loops`), Intermediate (`Functions`, `Lists and Tuples`), and Advanced (`Dictionaries and Sets`). Includes difficulty filtering, instant answer feedback with short explanations, `Previous` / `Next` / `Submit Quiz`, clickable question navigator, `60%` pass threshold, retry flow, and full attempt history saved to `localStorage` (including unsuccessful attempts). |
| **AI Python Tutor** | `#/tutor` | Multi-turn chat interface with `New Chat`, conversation switching, delete, auto-generated titles, beginner suggested prompt buttons, multiline code composer (`Enter` adds newline, `Ctrl+Enter` / `Cmd+Enter` sends), formatted replies with syntax-highlighted code blocks and `Copy` button, honest status indicator (`Ollama Local` or `Offline Helper Mode`), and persistent history under `pypilot:tutor-chats:v1`. |
| **Code Reviewer** | `#/code-review` | Split view with `submission.py` editor (`Ctrl+Enter` reviews), 4 starter sample snippets, `Clear`, empty-input validation, live Ollama review driven read-only by `.github/skills/code-review/SKILL.md`, 4 structured numbered cards (`1. Does It Work Correctly?`, `2. Possible Bugs`, `3. Suggested Improvement`, `4. Tests Needed`) with `Copy` buttons on code snippets, and Offline Helper Mode fallback. |
| **My Progress** | `#/progress` | 3 summary cards (`Completed Lessons`, `Quiz Performance`, `Study Streak`), pure-CSS 7-topic best-score bar chart (`Vars`, `Ops`, `Cond`, `Loops`, `Func`, `Lists`, `Dicts`), 3 Track Mastery progress bars (`Beginner Notes`, `Beginner Quizzes`, `Intermediate & Advanced Quizzes`), merged newest-first Learning Activity History, Core Beginner Checklist with direct `Open` links, and `Reset Local Progress` with inline confirmation. |

---

## Tech Stack

- **Frontend:** React `^19.3.1`, React DOM `^19.3.1`, TypeScript `^7.1.2`, Vite `^8.4.4`, Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), Lucide React `^1.94.0`
- **Fonts:** `DM Sans`, `Geist`, `Geist Mono` (loaded from Google Fonts in `index.html`)
- **In-Browser Python Runtime:** Pyodide `v0.27.5` (`pyodide.mjs` loaded dynamically from jsDelivr CDN inside an isolated module Web Worker at `src/lib/pyodideWorker.ts`)
- **Local AI Proxy:** Zero-dependency Node.js HTTP server (`server/index.mjs` using built-in `node:http`, `node:fs`, `node:path`, and `fetch`)
- **Local AI Provider:** Ollama (`http://localhost:11434`), default model `qwen2.5-coder:3b` (no Gemini or paid API key required)
- **Persistence:** Browser `localStorage` (`pypilot:progress:v1` and `pypilot:tutor-chats:v1`)

---

## Architecture Overview

```text
Browser (React 19 + TypeScript + Vite SPA, hash routing)
├── Read-only build-time content (Vite ?raw glob imports)
│   ├── knowledge/*.md                        (5 preserved beginner notes)
│   └── .github/skills/code-review/SKILL.md   (preserved 4-point review rubric)
├── Browser Persistence (localStorage)
│   ├── pypilot:progress:v1                   (completed lessons, recents, quiz attempts, streak)
│   └── pypilot:tutor-chats:v1                (AI Python Tutor conversation history)
├── Isolated Python Sandbox (Web Worker)
│   └── Pyodide v0.27.5 (Python 3.12 via jsDelivr CDN)
└── Optional Local AI Layer (dev proxy: /api → http://localhost:8787)
    ├── Node.js proxy (server/index.mjs)
    │   ├── GET  /api/health                  (checks Ollama reachability & model availability)
    │   ├── POST /api/tutor                   (forwards chat with beginner tutor prompt)
    │   └── POST /api/review                  (reads SKILL.md read-only as system prompt)
    └── Local Ollama (http://localhost:11434, model: qwen2.5-coder:3b)
        └── Automatic Offline Helper Mode fallback whenever proxy/Ollama is unreachable
```

---

## Getting Started

### Prerequisites

- **Node.js 20 or later** (includes built-in `fetch` required by `server/index.mjs`) and npm
- **Optional (for live local AI):** [Ollama](https://ollama.com/) with the `qwen2.5-coder:3b` model

### 1. Clone and Install

```bash
git clone https://github.com/Chetu2525/python-learning-assistant.git
cd python-learning-assistant
npm install
```

### 2. Run the Frontend

```bash
npm run dev
```

Open `http://localhost:5173/python-learning-assistant/` in your browser.

All core learning features (**Dashboard**, **Python Learning**, **Code Playground**, **Practice & Quizzes**, and **My Progress**) work immediately without Ollama. **AI Python Tutor** and **Code Reviewer** automatically run in **Offline Helper Mode** when the local proxy or Ollama is not running.

### 3. Enable Live Local AI with Ollama (Optional)

1. Install and start **Ollama** locally.
2. Pull the default model:
   ```bash
   ollama pull qwen2.5-coder:3b
   ```
3. *(Optional)* Copy `.env.example` to `.env` if you want to customize the endpoint, model, port, or allowed origin.
4. In a second terminal, start the zero-dependency Node.js proxy:
   ```bash
   npm run server
   ```
5. Click **Check** in **AI Python Tutor** or **Code Reviewer** to switch the status badge from `Offline Helper Mode` to `Ollama Local • qwen2.5-coder:3b`.

---

## Offline Fallback Behavior

When the local Node proxy (`localhost:8787`) or Ollama (`localhost:11434`) is unreachable, or when the configured model is not installed:

- `GET /api/health` returns `503` with an honest diagnostic message (and the UI displays **`Offline Helper Mode`** — never a fake online status).
- `POST /api/tutor` and `POST /api/review` return `503` with `{ fallback: true }`, and the frontend switches cleanly without crashing:
  - **AI Python Tutor** (`src/features/tutor/offlineHelper.ts`) provides rule-based guidance for core beginner topics, 8 common Python exceptions (`SyntaxError`, `IndentationError`, `NameError`, `TypeError`, `ZeroDivisionError`, `KeyError`, `IndexError`, `ValueError`), and basic pasted-code walkthroughs.
  - **Code Reviewer** (`src/features/codeReview/offlineReviewer.ts`) runs local heuristic checks (missing colons, unbalanced brackets, mutable default arguments, unguarded `/ len(...)` or `/ 0`, bare `except:`, `=` inside conditions) and formats output in the same 4-point numbered-list structure defined in `.github/skills/code-review/SKILL.md`.

---

## Environment Variables

Copy `.env.example` to `.env` to override defaults for `server/index.mjs`:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Base URL for the local Ollama instance. |
| `OLLAMA_MODEL` | `qwen2.5-coder:3b` | Ollama model used by `/api/health`, `/api/tutor`, and `/api/review`. |
| `PORT` | `8787` | Port for the local Node.js proxy (`npm run server`). |
| `ALLOWED_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for proxy requests. |
| `VITE_API_BASE_URL` | *(empty — uses Vite dev proxy)* | Optional frontend override pointing to an external proxy base URL when not using Vite's `/api` dev proxy. |

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server (`http://localhost:5173/python-learning-assistant/`) with `/api` proxied to `http://localhost:8787`. |
| `npm run server` | Start the zero-dependency Node.js Ollama proxy (`server/index.mjs`). |
| `npm run typecheck` | Run TypeScript type checking (`tsc -b --noEmit`). |
| `npm run build` | Type-check and build the static production bundle into `dist/`. |
| `npm run preview` | Preview the production build from `dist/` locally. |

---

## Project Structure

```text
python-learning-assistant/
├── .github/
│   └── skills/
│       └── code-review/
│           └── SKILL.md              # Preserved 4-point Python code review rubric (read-only)
├── knowledge/                        # Preserved core beginner Python notes (read-only)
│   ├── conditions.md
│   ├── data-types.md
│   ├── functions.md
│   ├── loops.md
│   └── variables.md
├── server/
│   └── index.mjs                     # Zero-dependency Node.js proxy for Ollama
├── src/
│   ├── components/
│   │   ├── layout/                   # AppShell, Sidebar, Topbar
│   │   ├── lessons/                  # MarkdownNoteView (read-only note & example renderer)
│   │   └── ui/                       # Shared Badge, Button, Card, ProgressBar, SectionHeader
│   ├── config/
│   │   └── navigation.ts             # Sidebar navigation configuration (7 screens)
│   ├── features/
│   │   ├── codeReview/               # CodeReviewerView, reviewClient, offlineReviewer, reviewSamples
│   │   ├── dashboard/                # DashboardView
│   │   ├── lessons/                  # LearnView
│   │   ├── placeholders/             # ModulePreviewView (retained, currently unused)
│   │   ├── playground/               # PlaygroundView, PythonCodeEditor, pythonHighlight, usePyodideRunner, examples
│   │   ├── practice/                 # PracticeView, quizData (7 topics × 4 MCQs = 28 questions)
│   │   ├── progress/                 # ProgressView
│   │   └── tutor/                    # TutorView, MessageContent, tutorClient, offlineHelper, tutorPrompts, tutorStorage, types
│   ├── lib/
│   │   ├── contentLoader.ts          # Read-only loader for knowledge/*.md & SKILL.md + roadmap metadata
│   │   ├── frontmatter.ts            # Browser-safe YAML frontmatter & heading parser
│   │   ├── pyodideWorker.ts          # Isolated Web Worker running Pyodide v0.27.5
│   │   └── storage.ts                # localStorage persistence (pypilot:progress:v1)
│   ├── types/
│   │   └── index.ts                  # Shared TypeScript interfaces
│   ├── App.tsx                       # Hash routing & top-level state coordination
│   ├── index.css                     # Tailwind CSS v4 @theme design tokens
│   ├── main.tsx                      # React entry point
│   └── vite-env.d.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts                    # base: '/python-learning-assistant/' + dev /api proxy
```

---

## Screenshots

All 7 screens captured at desktop resolution (`1440×900`) from the running application, including live Pyodide `3.12` execution and live local Ollama (`qwen2.5-coder:3b`) responses.

### 1. Dashboard
Real progress KPIs, Continue Learning preview, 3-stage Learning Roadmap, and Core Python Lessons.

![PyLearn AI Dashboard](docs/screenshots/dashboard.png)

### 2. Python Learning
Track filters, search, split lesson reader displaying preserved `knowledge/*.md` notes verbatim, copyable examples, and completion tracking.

![PyLearn AI Python Learning](docs/screenshots/python-learning.png)

### 3. Code Playground
Line-numbered, syntax-highlighted `main.py` editor running real Python 3.12 inside an isolated Pyodide Web Worker with live stdout and diagnostics.

![PyLearn AI Code Playground](docs/screenshots/code-playground.png)

### 4. Practice & Quizzes
28 beginner-friendly MCQs across 7 Python topics with difficulty filters, real completion status (`60%` pass threshold), best scores, and retry flow.

![PyLearn AI Practice and Quizzes](docs/screenshots/practice-quizzes.png)

### 5. AI Python Tutor
Conversation sidebar, suggested beginner prompts, live `Ollama Local • qwen2.5-coder:3b` tutoring, formatted explanations, and syntax-highlighted code blocks with copy buttons.

![PyLearn AI Python Tutor](docs/screenshots/ai-python-tutor.png)

### 6. Code Reviewer
Editable `submission.py` panel paired with live 4-point numbered review cards driven read-only by `.github/skills/code-review/SKILL.md`.

![PyLearn AI Code Reviewer](docs/screenshots/code-reviewer.png)

### 7. My Progress
Summary KPIs, 7-topic best-score bar chart, Track Mastery progress bars, merged Learning Activity History, and Core Beginner Checklist.

![PyLearn AI My Progress](docs/screenshots/my-progress.png)

---

## Local Data & Privacy

- All progress and chat data stay inside your browser's `localStorage`:
  - `pypilot:progress:v1` — completed lessons, recently accessed lessons, quiz attempts, study streak, and last active date.
  - `pypilot:tutor-chats:v1` — AI Python Tutor conversations.
- No account, external database, or paid AI API key is required.
- When running with local Ollama, prompts and code snippets stay on your machine between the browser, `localhost:8787`, and `localhost:11434`.

---

## Build & GitHub Pages Static Hosting Configuration

- `vite.config.ts` is configured with `base: '/python-learning-assistant/'`, and `src/App.tsx` uses **hash routing** (`#/dashboard`, `#/learn`, `#/playground`, `#/practice`, `#/tutor`, `#/code-review`, `#/progress`) so refreshes work on static subpath hosting.
- Run `npm run build` to produce the static bundle in `dist/`.
- **Note:** This repository does **not** currently include a GitHub Pages deployment workflow (`.github/workflows/`) and makes no claim of an active public deployment. If deployed to static hosting, Pyodide runs in the browser (requires internet access to fetch Pyodide from jsDelivr CDN), while live Ollama AI features require a running local/reachable proxy (`VITE_API_BASE_URL`); otherwise the app runs in **Offline Helper Mode**.

---

## Current Limitations

- **No `input()` support in Code Playground:** Calling `input()` raises a friendly `RuntimeError` explaining to assign a test value directly to a variable instead.
- **No automated test suite configured:** Available checks are `npm run typecheck` and `npm run build` (`package.json` has no `test` script).
- **7 planned curriculum lessons are syllabus previews only:** Only the 5 preserved beginner notes in `knowledge/*.md` have full written Markdown content; intermediate and advanced topics are shown as planned roadmap items.
- **No user accounts or cloud sync:** Progress and tutor chats are stored per browser via `localStorage`.
- **Live AI requires local setup:** Full AI tutoring and code reviews require Ollama running locally with `qwen2.5-coder:3b` and the Node proxy (`npm run server`).
- **CDN dependency for Pyodide:** The playground loads Pyodide `v0.27.5` from jsDelivr CDN on first visit to `#/playground`, so internet access is required to initialize Python execution.

---

## License

No license is specified yet.
