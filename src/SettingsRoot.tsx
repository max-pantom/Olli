import { useCallback, useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { emitTo } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { isTauriRuntime } from "./lib/tauriEnv";
import { MAIN_WEBVIEW_TARGET } from "./lib/panelPlacement";
import {
  DEFAULT_CODEX_APP_SERVER_MODEL,
  getStoredCharacter,
  getStoredCodexAppServerCwd,
  getStoredCodexAppServerModel,
  getStoredDragEnabled,
  getStoredProvider,
  getStoredTheme,
  setStoredCharacter,
  setStoredCodexAppServerCwd,
  setStoredCodexAppServerModel,
  setStoredDragEnabled,
  setStoredProvider,
  setStoredTheme,
  type OlliProviderId,
  type OlliThemeId,
} from "./lib/ollieSettings";
import { applyTheme } from "./lib/applyTheme";

const THEMES: OlliThemeId[] = ["peach", "midnight", "cloud", "moss"];
const PROVIDERS: { id: OlliProviderId; label: string }[] = [
  { id: "codex", label: "Codex (OpenAI API)" },
  { id: "codex-app", label: "Codex (local CLI bridge)" },
  { id: "claude", label: "Claude" },
  { id: "gemini", label: "Gemini" },
  { id: "copilot", label: "Copilot (proxy)" },
];
const CHARS = [
  { id: "orb", label: "Classic orb" },
  { id: "sprite", label: "HEVC sprite" },
  { id: "buddy", label: "HEVC buddy" },
];

export default function SettingsRoot() {
  const [provider, setProvider] = useState<OlliProviderId>(() => getStoredProvider());
  const [theme, setTheme] = useState<OlliThemeId>(() => getStoredTheme());
  const [character, setCharacter] = useState(() => getStoredCharacter());
  const [dragEnabled, setDragEnabled] = useState(() => getStoredDragEnabled());
  const [codexModel, setCodexModel] = useState(() => getStoredCodexAppServerModel());
  const [codexCwd, setCodexCwd] = useState(() => getStoredCodexAppServerCwd());
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.olliWin = "settings";
    applyTheme(getStoredTheme());
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    if (getStoredCodexAppServerCwd().trim()) return;
    void (async () => {
      try {
        const home = await invoke<string>("olli_home_dir");
        setCodexCwd(home);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const persist = useCallback(() => {
    setStoredProvider(provider);
    setStoredTheme(theme);
    setStoredCharacter(character);
    setStoredDragEnabled(dragEnabled);
    setStoredCodexAppServerModel(codexModel.trim() || DEFAULT_CODEX_APP_SERVER_MODEL);
    setStoredCodexAppServerCwd(codexCwd.trim());
    applyTheme(theme);
    window.dispatchEvent(new CustomEvent("olli-local-settings-changed"));
    void emitTo(MAIN_WEBVIEW_TARGET, "olli-sync-settings", {
      provider,
      theme,
      character,
      dragEnabled,
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  }, [character, codexCwd, codexModel, dragEnabled, provider, theme]);

  return (
    <div className="box-border flex h-full min-h-0 w-full flex-col bg-[var(--terminal-surface)] text-[var(--terminal-fg)]">
      <header className="flex shrink-0 items-center justify-between border-b border-[var(--terminal-border)] px-4 py-3">
        <div>
          <h1 className="font-display text-lg font-bold tracking-tight">Olli settings</h1>
          <p className="text-xs text-[var(--terminal-muted)]">
            Local Codex bridge uses{" "}
            <code className="rounded bg-black/25 px-1 py-0.5 font-mono text-[11px]">
              codex exec
            </code>
            {" "}through Tauri, with your configured working directory and model.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedFlash && (
            <span className="text-xs font-semibold text-[var(--terminal-accent)]">Saved</span>
          )}
          {isTauriRuntime() && (
            <button
              type="button"
              className="rounded-lg border border-[var(--terminal-border)] px-3 py-1.5 text-sm font-semibold hover:bg-white/5"
              onClick={() => void getCurrentWindow().close()}
            >
              Close
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <section className="mb-6">
          <h2 className="mb-2 font-display text-sm font-bold text-[var(--terminal-muted)]">Model</h2>
          <div className="flex flex-col gap-2">
            {PROVIDERS.map((p) => (
              <label
                key={p.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--terminal-border)] px-3 py-2 hover:bg-white/5"
              >
                <input
                  type="radio"
                  name="provider"
                  checked={provider === p.id}
                  onChange={() => setProvider(p.id)}
                  className="accent-[var(--terminal-accent)]"
                />
                <span className="text-sm">{p.label}</span>
              </label>
            ))}
          </div>
        </section>

        {provider === "codex-app" && (
          <section className="mb-6 rounded-xl border border-[var(--terminal-border)] bg-black/15 p-3">
            <h2 className="mb-2 font-display text-sm font-bold text-[var(--terminal-muted)]">
              Codex local CLI bridge
            </h2>
            <p className="mb-2 text-xs text-[var(--terminal-muted)]">
              Olli runs the installed <code className="rounded bg-black/25 px-1 py-0.5 font-mono text-[11px]">codex</code> CLI directly. Make sure you can run it in Terminal first and that you are logged in.
            </p>
            <label className="mb-2 block text-xs text-[var(--terminal-muted)]">
              Model id
              <input
                value={codexModel}
                onChange={(e) => setCodexModel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--terminal-border)] bg-black/20 px-2 py-1.5 font-mono text-sm outline-none focus:ring-1 focus:ring-[var(--terminal-accent)]"
                placeholder={DEFAULT_CODEX_APP_SERVER_MODEL}
              />
            </label>
            <label className="block text-xs text-[var(--terminal-muted)]">
              Working directory
              <input
                value={codexCwd}
                onChange={(e) => setCodexCwd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--terminal-border)] bg-black/20 px-2 py-1.5 font-mono text-sm outline-none focus:ring-1 focus:ring-[var(--terminal-accent)]"
                placeholder="/your/project"
              />
            </label>
          </section>
        )}

        <section className="mb-6">
          <h2 className="mb-2 font-display text-sm font-bold text-[var(--terminal-muted)]">Theme</h2>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold capitalize ${
                  theme === t
                    ? "border-[var(--terminal-accent)] bg-[var(--terminal-accent)]/15"
                    : "border-[var(--terminal-border)] hover:bg-white/5"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 font-display text-sm font-bold text-[var(--terminal-muted)]">Character</h2>
          <div className="flex flex-col gap-2">
            {CHARS.map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--terminal-border)] px-3 py-2 hover:bg-white/5"
              >
                <input
                  type="radio"
                  name="character"
                  checked={character === c.id}
                  onChange={() => setCharacter(c.id)}
                  className="accent-[var(--terminal-accent)]"
                />
                <span className="text-sm">{c.label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 font-display text-sm font-bold text-[var(--terminal-muted)]">
            Interaction
          </h2>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--terminal-border)] px-3 py-3 hover:bg-white/5">
            <input
              type="checkbox"
              checked={dragEnabled}
              onChange={(e) => setDragEnabled(e.target.checked)}
              className="mt-0.5 accent-[var(--terminal-accent)]"
            />
            <span>
              <span className="block text-sm font-semibold">Enable window dragging</span>
              <span className="mt-0.5 block text-xs text-[var(--terminal-muted)]">
                When off, orb clicks only open chat and the drag strip is disabled.
              </span>
            </span>
          </label>
        </section>

        <button
          type="button"
          onClick={persist}
          className="w-full rounded-xl bg-[var(--color-olli-core)] py-2.5 font-display text-sm font-bold text-white shadow-lg hover:opacity-95"
        >
          Save & sync to chat canvas
        </button>

        <p className="mt-4 text-center text-[11px] text-[var(--terminal-muted)]">
          Shortcut: ⌘⇧, (Command+Shift+Comma) opens this window.
        </p>
      </div>
    </div>
  );
}
