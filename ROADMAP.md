# Olli roadmap

This is a **living build plan** beyond the current proof (float + chat + text file drop + one OpenAI-compatible backend). For product principles and deep UX, see [Olli_spec.md](./Olli_spec.md).

---

## Now (shipped baseline)

- Transparent frameless overlay, always-on-top, drag orb, double-click park, global hide/summon
- In-memory chat thread + ephemeral reply bubble
- Native file drop → Rust reads allowed text extensions → file chip → model sees content
- Single provider path: Rust `olli_chat` → `/chat/completions` (env key)

---

## Next — presence and trust (still before “big agent” features)

| Item | Why |
|------|-----|
| **Click-through when idle** | Olli visible but not blocking clicks; wake on hover/hotkey |
| **Per-edge snap** (not only bottom-right) | Left/right/top dock, remember preference |
| **Multi-monitor polish** | Park on correct monitor, move with cursor across displays |
| **Window size / hitbox tuning** | Smaller footprint when chat closed; crisp drag target |
| **Accessibility** | Keyboard focus trap in dock, screen reader labels, reduce-motion respected everywhere |
| **Secure key storage** | macOS Keychain / equivalent instead of raw env-only |

**Success check:** You can work all day with Olli visible and rarely fight the window.

---

## Next — conversation and providers

| Item | Why |
|------|-----|
| **Streaming tokens** to bubble + dock | Feels alive; less “dead wait” |
| **Provider adapter in Rust or TS** | Formal `ProviderAdapter` boundary; swap models without UI rewrites |
| **Codex / CLI path** (if distinct from Chat API) | First-class coding brain behind Olli, not only HTTP |
| **Light “manual override”** | One gesture to force model when auto-route exists later |
| **Vision path** for images / future region capture | Screenshots and PNG drops |

**Success check:** Talking to Olli still feels like Olli; power users can see *what* answered when it matters.

---

## Next — files and context

| Item | Why |
|------|-----|
| **Folder attach** + scoped permission | “This project” as context, not one file at a time |
| **Larger / smarter file handling** | Chunking, outline-first for big files, clear “too large” UX |
| **PDF / rich types** | Extract text or delegate to a tool; never silent failure |
| **Clipboard “paste as context”** | User-initiated only (blind-by-default) |

**Success check:** Dropping or attaching context is faster than opening another app.

---

## Later — agentic (only after the above feels obvious)

| Item | Why |
|------|-----|
| **Diff preview + approve / reject** | Trust before write |
| **Apply patches** to allowed paths | Real coding loop |
| **Sandboxed command proposals** | Optional terminal with explicit scope |
| **Task cards + phases** | Long jobs without turning into a chat app |

**Success check:** Olli suggests first, acts second; nothing touches disk without a clear moment of consent.

---

## Later — memory and settings

| Item | Why |
|------|-----|
| **SQLite (or similar)** | Task history, per-project memory, prefs |
| **Opt-in “knows you” prefs** | Short answers, tone — inspectable, not creepy |
| **Minimal settings** | Hotkeys, always-on-top, click-through, default model |

**Success check:** Memory reduces repetition without hiding what Olli remembers.

---

## Later — capture and “watch” (explicit consent)

| Item | Why |
|------|-----|
| **Screen region selection** | “What’s wrong here?” flow |
| **Optional watch mode** | Never default; clear on/off and indicator |

**Success check:** No surprise surveillance; every capture is user-placed.

---

## Emotional layer (ongoing, not a single milestone)

- Richer **state machine** tied to task outcome (happy / confused / cautious)
- **Timing rules** — less motion when you’re typing; settle after success
- Optional **Rive** or sprite layer if vector motion hits limits

**Success check:** Motion reads as *state*, not decoration.

---

## Explorers (only if they pass the rule)

> Does this make Olli feel **more alive**, **more useful**, or **more trusted**?

If not, it waits.

Examples: voice, plugin marketplace, full autonomous browsing, heavy theming.

---

## Suggested order of execution

1. Click-through + streaming + keychain  
2. Folder attach + chunking for files  
3. Provider interface + second backend (e.g. local Ollama)  
4. Region capture + vision  
5. Diff / approve / apply for code  
6. SQLite + project memory  
7. Polish states and onboarding  

Adjust based on what you demo next; **presence and chat quality beat feature count**.
