# PullLens — GitHub Review Intelligence

A **100% private Chrome Extension (Manifest V3)** that injects an AI-powered code review cockpit directly into GitHub Pull Request pages (`https://github.com/*/pull/*`) using your own API key (BYOK).

## Core Features

- **Summary Tab** — PR progress bar, **Overall Risk** (`0–100`), **Complexity** (`1–10`), estimated review time, **Purpose**, **Business Impact**, and **Potential Risks**.
- **Guided Reading Storybook (`Story` Tab)** — Replaces GitHub's alphabetical file list with a dependency-ordered walkthrough (`Schema → Security → Config → Contract → Core → API → UI → Tests → Docs`), **Narrative Arc**, *What to verify* hints, clickable `Reads from` / `Used by` pills, and **Auto-jump** DOM scrolling + diff highlighting.
- **Files & AI Explainer (`Files` Tab)** — Categorizes files (`Security`, `Database`, `Infrastructure`, `Dependencies`, `Config`, `Backend`, `Frontend`, `Tests`, `Docs`), supports multi-filter search, and generates cached per-file breakdowns (**What Changed**, **Why It Changed**, **What to Review & Edge Cases**, **Questions to Ask Author**).
- **Risks Tab** — Merges instant regex diff scanning (SQL injection, hardcoded secrets, XSS, N+1 queries, empty `catch` blocks, null dereferences, missing validation/tests, race conditions) with AI-detected concerns and confidence scores.
- **UI & Setup** — Resizable right-docked side panel (`320px–700px`), light/dark theme toggle, persistent per-file review progress, and a 4-step onboarding wizard.

## How It Works

- **Content Script** (`src/content/index.tsx`) — Observes GitHub SPA/Turbo navigation and mounts `<SidePanel />` on PR pages.
- **Data Collection** (`src/services/github/api.ts`) — Fetches PR metadata, paginated files/diffs, commits, and reviews from `api.github.com` (with optional PAT for private repos).
- **Local Pre-Analysis** (`src/services/analysis/`) — Runs file categorization (`categorizer.ts`), regex concern detection (`concern-detector.ts`), and intra-PR import graph + topological sorting (`storybook.ts`).
- **AI Router** (`src/services/ai/router.ts`) — Sends token-budgeted prompts directly from your browser to your provider and merges AI output with local dependency edges and concerns.
- **Caching & State** (`src/services/cache/idb-cache.ts`, `src/store/`) — Caches PR analyses (configurable `1h–72h`), file explanations (`7d`), and review progress in IndexedDB; persists settings and keys in `chrome.storage.local`.
- **Service Worker** (`src/background/index.ts`) — Updates the extension toolbar badge state across PR tabs.

## Supported AI Providers

- **OpenAI** — `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`, `o3-mini`, `gpt-3.5-turbo`
- **Anthropic Claude** — `claude-3-5-sonnet-20241022`, `claude-3-5-haiku-20241022`, `claude-3-opus-20240229`, `claude-3-sonnet-20240229`
- **Google Gemini** — `gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-2.0-flash`, `gemini-1.0-pro`
- **Groq** — `llama-3.3-70b-versatile`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `llama-3.1-8b-instant` *(with fallback mapping for deprecated models)*
- **OpenRouter** — `anthropic/claude-3.5-sonnet`, `openai/gpt-4o`, `google/gemini-pro-1.5`, `meta-llama/llama-3.1-70b-instruct`, `deepseek/deepseek-r1`
- **Custom** — Any OpenAI-compatible endpoint (Ollama, LM Studio, vLLM)

## Project Structure

- `manifest.json` — MV3 manifest (`storage`, `activeTab`, `scripting`, `tabs`, GitHub & provider host permissions)
- `src/background/` — MV3 service worker
- `src/content/` — Content script, `PanelRoot`, CSS theme tokens & layer-scoped reset (`content.css`)
- `src/popup/` — Toolbar popup status view
- `src/components/` — `onboarding/`, `layout/`, `dashboard/`, `storybook/`, `files/`, `concerns/`, `ui/`
- `src/services/` — `github/`, `analysis/`, `ai/` (router, prompt builder, providers), `cache/`
- `src/store/` — Zustand stores (`analysis.ts`, `progress.ts`, `settings.ts`)
- `src/utils/` — URL parser, GitHub DOM diff navigator, theme detector, token estimator
- `scripts/patch-build.mjs` — Strips stray `pull;` emitted by `@crxjs/vite-plugin` beta after `vite build`

## Quick Start

- **Prerequisites** — Node.js 18+ and Chrome/Chromium
- **Install & Build** — Run `npm install` then `npm run build` (or `npm run dev` for watch mode)
- **Load in Chrome** — Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select `dist/`
- **Tech Stack** — React 18, TypeScript, Vite 5 + CRXJS, Tailwind CSS v3, Framer Motion, Zustand, IndexedDB (`idb`)

## License

MIT
