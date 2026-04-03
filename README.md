# Olli

Small **desktop companion**: a transparent **main** window with **orb + chat in one surface** (same layout as browser dev). Built with **Tauri 2**, **React**, **Tailwind v4**, and **Framer Motion**. Chat can use **OpenAI-compatible HTTP** (Rust), **Claude**, **Gemini**, **Copilot proxies**, or a local **Codex app server** over **WebSocket** (TypeScript). See [ROADMAP.md](./ROADMAP.md) for planned work.

---

## Architecture (what we have now)

### Two Tauri webviews

| Window label     | URL query              | React root      | Role |
|-----------------|------------------------|-----------------|------|
| `main`          | (default)              | `OlliMonolith`  | Frameless transparent: drag strip, chat dock, orb or HEVC character. |
| `olli-settings` | `?olliWin=settings`    | `SettingsRoot`  | Decorated window: model, Codex WS URL/model/cwd, theme, character. |

`npm run dev` (no Tauri) also uses **`OlliMonolith`** — identical UX in the browser.

Routing: `src/App.tsx` — `?olliWin=settings` for settings; otherwise **`OlliMonolith`**.

### Cross-window events

Settings saves **`emitTo(MAIN_WEBVIEW_TARGET, "olli-sync-settings", …)`** so the **`main`** webview updates provider/theme/character/drag without relying on string label targets. **`MAIN_WEBVIEW_TARGET`** is `{ kind: 'Webview', label: 'main' }` (`src/lib/panelPlacement.ts`).

**Global shortcuts** (`src/lib/olliShortcuts.ts`) dispatch **`CustomEvent`s** on `window` (`src/lib/olliAppEvents.ts`) so **⌘⇧C** / **⌘⇧B** etc. toggle or open chat in the same webview.

### Chat pipeline

- **`OlliMonolith`** calls **`codexOpenAIProvider`** (`invoke("olli_chat", …)`) or **`codexAppServerProvider`** (WebSocket) when the stored provider is **`codex-app`**.
- **Rust** (`src-tauri/src/chat.rs`): `olli_chat` routes by `provider` — `codex` / `openai`, `claude`, `gemini`, `copilot` (OpenAI-compatible base URL + key env vars).
- **Attachments**: text files via **`read_text_file`** (path from native drop) or pasted content; size/extension limits are enforced in Rust.

### Window behavior

- **Main** (`tauri.conf.json`): transparent, no decorations, **`shadow: false`**, **`alwaysOnTop: true`**. **`useOlliWindowFit`** sizes the native window to the chat + orb shell.
- **Settings**: normal title bar; **`alwaysOnTop: true`**.

### Input & shortcuts

- **Orb / character**: **`OrbMoveHandle`** (mini bar) + top **`WindowDragStrip`** move the window; body uses **`useTauriOrbDrag`** with **handle-only** threshold in Tauri (**⌘/Ctrl + drag** on the body still moves). **Click** toggles chat; **double-click** parks in the corner.
- **Global shortcuts** (registered from main): **⌘⇧O** hide/show window, **⌘⇧C** toggle chat, **⌘⇧P** park, **⌘⇧B** show + open chat, **⌘⇧,** settings.
- **Slash commands** in the chat input (`/clear`, `/copy`, `/help`) work even while a reply is **busy**; **`/clear`** invalidates in-flight generations so stale replies don’t repopulate the thread.

### Persistence

Provider, theme, character, Codex app-server URL/model/cwd: **`localStorage`** via `src/lib/ollieSettings.ts`. The settings window **emits** to **`main`** on save; the app menu updates **`localStorage`** and the same **`CustomEvent`** refresh.

---

## Stack

- **Tauri 2** — transparent webviews, `macOSPrivateApi` for real transparency on macOS, global shortcuts, updater/process plugins where configured.
- **React + TypeScript + Vite**
- **Tailwind CSS v4** + **Framer Motion**

---

## Develop

```bash
npm install
export OPENAI_API_KEY=sk-...   # or OLLI_OPENAI_API_KEY (Codex / OpenAI path)
npm run tauri dev
```

**Rust / OpenAI-compatible (`olli_chat`):**

- `OLLI_CHAT_MODEL` — default `gpt-4o-mini`
- `OLLI_OPENAI_BASE_URL` — default `https://api.openai.com/v1`
- **Claude:** `ANTHROPIC_API_KEY`, optional `OLLI_CLAUDE_MODEL`
- **Gemini:** `GEMINI_API_KEY` or `GOOGLE_API_KEY`, optional `OLLI_GEMINI_MODEL`
- **Copilot proxy:** `OLLI_COPILOT_API_KEY`, `OLLI_COPILOT_BASE_URL`, optional `OLLI_COPILOT_MODEL`

**Codex app server (provider “Codex app server” in UI):**

- Run e.g. `codex app-server --listen ws://127.0.0.1:4500`
- Configure WebSocket URL, model id, and optional **cwd** in **Settings (⌘⇧,)**.

Plain Vite (single-page monolith, browser drop only):

```bash
npm run dev
```

---

## Build

```bash
npm run build
npm run tauri build
```

---

## Handy entry points in the repo

| Area | Location |
|------|-----------|
| App / route split | `src/App.tsx`, `src/main.tsx` |
| Orb + chat (single window) | `src/OlliMonolith.tsx` |
| Settings window | `src/SettingsRoot.tsx`, `src/lib/openSettingsWindow.ts` |
| `MAIN_WEBVIEW_TARGET` (settings → main) | `src/lib/panelPlacement.ts` |
| Shortcut → UI bridge | `src/lib/olliAppEvents.ts` |
| Global shortcuts | `src/lib/olliShortcuts.ts` |
| App menu | `src/lib/appMenu.ts` |
| Rust chat + `read_text_file` + `olli_home_dir` | `src-tauri/src/chat.rs`, `src-tauri/src/lib.rs` |
| Window auto-size | `src/hooks/useOlliWindowFit.ts` |
| Themes | `src/index.css`, `src/lib/applyTheme.ts` |

---

## IDE

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
