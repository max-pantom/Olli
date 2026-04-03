/**
 * Single-window layout: orb + chat in one surface (browser dev and Tauri `main`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
import { PhysicalPosition } from "@tauri-apps/api/dpi";
import { invoke } from "@tauri-apps/api/core";
import { CompanionBody } from "./components/CompanionBody";
import { CharacterVideo } from "./components/CharacterVideo";
import { OnboardingModal } from "./components/OnboardingModal";
import { OrbMoveHandle } from "./components/OrbMoveHandle";
import { ChatDock } from "./components/ChatDock";
import { EphemeralReply } from "./components/EphemeralReply";
import { FileChip } from "./components/FileChip";
import { ThinkingBubble } from "./components/ThinkingBubble";
import { codexOpenAIProvider } from "./providers/codexOpenAI";
import { codexAppServerProvider, resetCodexAppServerSession } from "./providers/codexAppServer";
import type { AttachedItem, OlliMessage, OlliProviderId, OlliState } from "./types/olli";
import { isTauriRuntime } from "./lib/tauriEnv";
import { useOlliWindowFit } from "./hooks/useOlliWindowFit";
import { WindowDragStrip } from "./components/WindowDragStrip";
import {
  getStoredCharacter,
  getStoredDragEnabled,
  getStoredProvider,
  getStoredTheme,
  setStoredCharacter,
  setStoredDragEnabled,
  setStoredProvider,
  setStoredTheme,
  isOnboardingDone,
  setOnboardingDone,
  providerLabel,
  type OlliThemeId,
} from "./lib/ollieSettings";
import { applyTheme } from "./lib/applyTheme";
import { randomThinkingPhrase } from "./lib/thinkingPhrases";
import { playCompletionSound } from "./lib/playCompletionSound";
import { installAppMenu } from "./lib/appMenu";
import { registerOlliGlobalShortcuts } from "./lib/olliShortcuts";
import {
  OLLI_APP_CLOSE_CHAT,
  OLLI_APP_CORNER_FAILED,
  OLLI_APP_CORNER_PARKED,
  OLLI_APP_MAIN_SHOW,
  OLLI_APP_OPEN_CHAT,
  OLLI_APP_TOGGLE_CHAT,
} from "./lib/olliAppEvents";

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function errText(e: unknown): string {
  if (typeof e === "string") return e;
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}

const SLASH_HELP_TEXT = `**Commands**
/clear — clear this thread
/copy — copy the last assistant reply
/help — show this message

**Shortcuts:** ⌘⇧O show/hide main window · ⌘⇧C toggle chat · ⌘⇧P park in corner · ⌘⇧B show & open chat · ⌘⇧, settings

Use the **menu bar** or **⌘⇧,** for **models**, **Codex app server**, **theme**, and **character**.`;

export default function OlliMonolith() {
  const shellRef = useRef<HTMLDivElement>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<OlliMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [attached, setAttached] = useState<AttachedItem | null>(null);
  const [ephemeralText, setEphemeralText] = useState<string | null>(null);
  const [nativeDragging, setNativeDragging] = useState(false);
  const [hoverBlob, setHoverBlob] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [responding, setResponding] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [webDragOver, setWebDragOver] = useState(false);
  const [provider, setProvider] = useState<OlliProviderId>(() => getStoredProvider());
  const [dragEnabled, setDragEnabled] = useState(() => getStoredDragEnabled());
  const [thinkingPhrase, setThinkingPhrase] = useState<string | null>(null);
  const [characterId, setCharacterId] = useState(() => getStoredCharacter());
  const [videoBroken, setVideoBroken] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !isOnboardingDone());
  const [orbDropEcho, setOrbDropEcho] = useState<string | null>(null);
  const orbDropEchoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const lastActivity = useRef(Date.now());
  const chatReplyGeneration = useRef(0);

  const tauri = isTauriRuntime();
  const useOrb = characterId === "orb" || videoBroken;

  const lastAssistant = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant"),
    [messages],
  );

  const bumpActivity = useCallback(() => {
    lastActivity.current = Date.now();
    setSleeping(false);
  }, []);

  useEffect(() => {
    applyTheme(getStoredTheme());
  }, []);

  useEffect(() => {
    if (!tauri) return;
    const w = getCurrentWindow();
    void w.show().catch(() => {});
    void w.setIgnoreCursorEvents(false).catch(() => {});
    void w.setShadow(false).catch(() => {});
  }, [tauri]);

  useEffect(() => {
    if (!tauri) return;
    void installAppMenu().catch((e) => console.warn("App menu:", e));
  }, [tauri]);

  useEffect(() => {
    if (!tauri) return;
    let cancelled = false;
    let unreg: (() => void) | undefined;
    void registerOlliGlobalShortcuts().then((fn) => {
      if (cancelled) fn();
      else unreg = fn;
    });
    return () => {
      cancelled = true;
      unreg?.();
    };
  }, [tauri]);

  useEffect(() => {
    if (!tauri) return;
    let unlisten: (() => void) | undefined;
    void getCurrentWebviewWindow()
      .listen<{ theme?: OlliThemeId; character?: string; dragEnabled?: boolean; provider?: OlliProviderId }>(
        "olli-sync-settings",
        (ev) => {
          const p = ev.payload;
          if (p.theme) {
            setStoredTheme(p.theme);
            applyTheme(p.theme);
          }
          if (p.character) {
            setStoredCharacter(p.character);
            setCharacterId(p.character);
            setVideoBroken(false);
          }
          if (typeof p.dragEnabled === "boolean") {
            setStoredDragEnabled(p.dragEnabled);
            setDragEnabled(p.dragEnabled);
          }
          if (p.provider) {
            setStoredProvider(p.provider);
            setProvider(p.provider);
          }
        },
      )
      .then((u) => {
        unlisten = u;
      });
    return () => {
      unlisten?.();
    };
  }, [tauri]);

  useEffect(() => {
    const onRefresh = () => {
      setDragEnabled(getStoredDragEnabled());
      setCharacterId(getStoredCharacter());
      setVideoBroken(false);
      setProvider(getStoredProvider());
      applyTheme(getStoredTheme());
    };
    window.addEventListener("olli-local-settings-changed", onRefresh);
    return () => window.removeEventListener("olli-local-settings-changed", onRefresh);
  }, []);

  useEffect(() => {
    if (!tauri) return;
    const onToggle = () => {
      bumpActivity();
      setChatOpen((o) => !o);
    };
    const onOpen = () => {
      bumpActivity();
      setChatOpen(true);
    };
    const onCloseChat = () => setChatOpen(false);
    const onMainShow = () => {
      bumpActivity();
      setChatOpen(true);
    };
    const onParked = () => {
      setEphemeralText("Tucked into the corner.");
      window.setTimeout(() => setEphemeralText(null), 2500);
    };
    const onParkFail = () => {
      setEphemeralText("Couldn’t move the window just now.");
      window.setTimeout(() => setEphemeralText(null), 2500);
    };
    window.addEventListener(OLLI_APP_TOGGLE_CHAT, onToggle);
    window.addEventListener(OLLI_APP_OPEN_CHAT, onOpen);
    window.addEventListener(OLLI_APP_CLOSE_CHAT, onCloseChat);
    window.addEventListener(OLLI_APP_MAIN_SHOW, onMainShow);
    window.addEventListener(OLLI_APP_CORNER_PARKED, onParked);
    window.addEventListener(OLLI_APP_CORNER_FAILED, onParkFail);
    return () => {
      window.removeEventListener(OLLI_APP_TOGGLE_CHAT, onToggle);
      window.removeEventListener(OLLI_APP_OPEN_CHAT, onOpen);
      window.removeEventListener(OLLI_APP_CLOSE_CHAT, onCloseChat);
      window.removeEventListener(OLLI_APP_MAIN_SHOW, onMainShow);
      window.removeEventListener(OLLI_APP_CORNER_PARKED, onParked);
      window.removeEventListener(OLLI_APP_CORNER_FAILED, onParkFail);
    };
  }, [tauri, bumpActivity]);

  useEffect(() => {
    if (!busy) {
      setThinkingPhrase(null);
      return;
    }
    setThinkingPhrase(randomThinkingPhrase());
    const t = window.setInterval(() => setThinkingPhrase(randomThinkingPhrase()), 2200);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() - lastActivity.current > 90_000) setSleeping(true);
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  const attachFromPath = useCallback(
    async (path: string) => {
      bumpActivity();
      const name = path.split(/[/\\]/).pop() ?? "file";
      setEphemeralText(`📎 Reading “${name}”…`);
      setChatOpen(true);
      try {
        const content = await invoke<string>("read_text_file", { path });
        setAttached({
          id: uid(),
          kind: "file",
          name,
          path,
          textContent: content,
        });
        setEphemeralText(`Got “${name}” — what should we do with it?`);
      } catch (e) {
        setEphemeralText(errText(e));
      }
    },
    [bumpActivity],
  );

  useEffect(() => {
    if (!tauri) return;
    let unlisten: (() => void) | undefined;
    void getCurrentWebview()
      .onDragDropEvent((e) => {
        const p = e.payload;
        if (p.type === "enter" || p.type === "over") {
          setNativeDragging(true);
          bumpActivity();
        }
        if (p.type === "leave") setNativeDragging(false);
        if (p.type === "drop") {
          setNativeDragging(false);
          bumpActivity();
          const path = p.paths[0];
          if (path) {
            const name = path.split(/[/\\]/).pop() ?? "file";
            if (orbDropEchoTimer.current) window.clearTimeout(orbDropEchoTimer.current);
            setOrbDropEcho(`“${name}” → chat`);
            orbDropEchoTimer.current = window.setTimeout(() => {
              setOrbDropEcho(null);
              orbDropEchoTimer.current = null;
            }, 2800);
            void attachFromPath(path);
          }
        }
      })
      .then((u) => {
        unlisten = u;
      });
    return () => {
      unlisten?.();
      if (orbDropEchoTimer.current) window.clearTimeout(orbDropEchoTimer.current);
    };
  }, [tauri, attachFromPath, bumpActivity]);

  const parkCorner = useCallback(async () => {
    bumpActivity();
    try {
      const w = getCurrentWindow();
      const mon = await currentMonitor();
      if (!mon) return;
      const size = await w.outerSize();
      const wa = mon.workArea;
      const margin = 20;
      const x = wa.position.x + wa.size.width - size.width - margin;
      const y = wa.position.y + wa.size.height - size.height - margin;
      await w.setPosition(new PhysicalPosition(x, y));
      setEphemeralText("Tucked into the corner.");
      window.setTimeout(() => setEphemeralText(null), 2500);
    } catch {
      setEphemeralText("Couldn’t move the window just now.");
      window.setTimeout(() => setEphemeralText(null), 2500);
    }
  }, [bumpActivity]);

  const onVideoFailed = useCallback(() => {
    setVideoBroken(true);
    setStoredCharacter("orb");
    window.dispatchEvent(new CustomEvent("olli-local-settings-changed"));
  }, []);

  const copyLastResponse = useCallback(async () => {
    if (!lastAssistant?.content) {
      setEphemeralText("Nothing to copy yet.");
      window.setTimeout(() => setEphemeralText(null), 2000);
      return;
    }
    try {
      await navigator.clipboard.writeText(lastAssistant.content);
      setEphemeralText("Copied last reply.");
      window.setTimeout(() => setEphemeralText(null), 2000);
    } catch {
      setEphemeralText("Couldn’t access the clipboard.");
      window.setTimeout(() => setEphemeralText(null), 2500);
    }
  }, [lastAssistant]);

  const handleSlashCommand = useCallback(
    (raw: string): boolean => {
      const line = raw.trim();
      if (!line.startsWith("/")) return false;
      const [cmd0, ...rest] = line.slice(1).split(/\s+/);
      const cmd = (cmd0 ?? "").toLowerCase();
      const arg = rest.join(" ").trim();
      if (cmd === "clear") {
        resetCodexAppServerSession();
        chatReplyGeneration.current += 1;
        setBusy(false);
        setMessages([]);
        setInput("");
        setEphemeralText("Thread cleared.");
        window.setTimeout(() => setEphemeralText(null), 1600);
        return true;
      }
      if (cmd === "copy") {
        void copyLastResponse();
        setInput("");
        return true;
      }
      if (cmd === "help") {
        setInput("");
        setMessages((m) => [
          ...m,
          {
            id: uid(),
            role: "assistant",
            content: SLASH_HELP_TEXT + (arg ? `\n\n_Note:_ ${arg}` : ""),
            createdAt: Date.now(),
          },
        ]);
        return true;
      }
      setEphemeralText(`Unknown command /${cmd}. Try /help`);
      window.setTimeout(() => setEphemeralText(null), 2500);
      setInput("");
      return true;
    },
    [copyLastResponse],
  );

  const runReply = useCallback(
    async (userText: string) => {
      const trimmed = userText.trim();
      if (!trimmed) return;
      bumpActivity();
      const gen = ++chatReplyGeneration.current;
      const userMsg: OlliMessage = {
        id: uid(),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
      };
      setMessages((m) => [...m, userMsg]);
      setInput("");
      setBusy(true);
      try {
        const history = [...messagesRef.current, userMsg]
          .filter((x) => x.role === "user" || x.role === "assistant")
          .slice(-24);
        const out =
          provider === "codex-app"
            ? await codexAppServerProvider.sendMessage({
                messages: history,
                attachments: attached ? [attached] : undefined,
                provider,
              })
            : await codexOpenAIProvider.sendMessage({
                messages: history,
                attachments: attached ? [attached] : undefined,
                provider,
              });
        if (gen !== chatReplyGeneration.current) return;
        const asst: OlliMessage = {
          id: uid(),
          role: "assistant",
          content: out.text,
          createdAt: Date.now(),
        };
        setMessages((m) => [...m, asst]);
        setEphemeralText(out.text);
        setResponding(true);
        playCompletionSound();
        window.setTimeout(() => setResponding(false), 2200);
      } catch (e) {
        if (gen !== chatReplyGeneration.current) return;
        const msg = errText(e);
        const asst: OlliMessage = {
          id: uid(),
          role: "assistant",
          content: msg,
          createdAt: Date.now(),
        };
        setMessages((m) => [...m, asst]);
        setEphemeralText(msg);
      } finally {
        if (gen === chatReplyGeneration.current) setBusy(false);
      }
    },
    [attached, bumpActivity, provider],
  );

  const onSend = useCallback(() => {
    const t = input.trim();
    if (!t) return;
    if (busy && !t.startsWith("/")) return;
    if (handleSlashCommand(t)) return;
    void runReply(t);
  }, [input, busy, handleSlashCommand, runReply]);

  const onQuickAction = useCallback(
    (label: string) => {
      void runReply(attached ? `${label} (see attached file)` : label);
    },
    [attached, runReply],
  );

  const attachWebFile = useCallback(
    (file: File) => {
      bumpActivity();
      const reader = new FileReader();
      reader.onload = () => {
        setAttached({
          id: uid(),
          kind: "file",
          name: file.name,
          textContent: String(reader.result ?? ""),
        });
        setChatOpen(true);
        setEphemeralText(`Got “${file.name}” — what should we do with it?`);
      };
      reader.onerror = () => setEphemeralText("Couldn’t read that file in the browser.");
      reader.readAsText(file);
    },
    [bumpActivity],
  );

  let bodyState: OlliState = "idle";
  if (nativeDragging) bodyState = "receiving";
  else if (busy) bodyState = "thinking";
  else if (responding) bodyState = "responding";
  else if (inputFocused) bodyState = "listening";
  else if (hoverBlob) bodyState = "hover";
  else if (sleeping) bodyState = "sleeping";

  const handleIdleMotion = tauri && bodyState === "idle" && !hoverBlob && !nativeDragging;

  useOlliWindowFit(shellRef, [
    chatOpen,
    attached,
    ephemeralText,
    messages.length,
    busy,
    nativeDragging,
    thinkingPhrase,
    hoverBlob,
    characterId,
    videoBroken,
    orbDropEcho,
    tauri,
  ]);

  return (
    <div
      className={`olli-canvas-root relative box-border flex w-full flex-1 flex-col justify-end transition-colors ${
        tauri ? "min-h-full overflow-visible" : "min-h-screen"
      } ${nativeDragging || webDragOver ? "bg-[var(--color-olli-core)]/12" : ""}`}
      style={
        tauri && !nativeDragging && !webDragOver
          ? { backgroundColor: "rgba(0,0,0,0.004)" }
          : undefined
      }
      onDragOver={
        tauri
          ? undefined
          : (e) => {
              e.preventDefault();
              setWebDragOver(true);
            }
      }
      onDragLeave={tauri ? undefined : () => setWebDragOver(false)}
      onDrop={
        tauri
          ? undefined
          : (e) => {
              e.preventDefault();
              setWebDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) attachWebFile(f);
            }
      }
    >
      {tauri && nativeDragging && (
        <p
          className="pointer-events-none absolute left-1/2 top-2 z-[50] max-w-[min(92vw,200px)] -translate-x-1/2 text-center font-display text-[10px] font-bold tracking-wide text-white/85 drop-shadow-md"
          aria-live="polite"
        >
          Drop file to attach
        </p>
      )}
      <AnimatePresence>
        {tauri && orbDropEcho && (
          <motion.div
            key={orbDropEcho}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-none absolute bottom-3 left-1/2 z-[50] max-w-[min(92vw,240px)] -translate-x-1/2 rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-center font-display text-[10px] font-semibold text-white/90 shadow-lg backdrop-blur-md"
            role="status"
          >
            {orbDropEcho}
          </motion.div>
        )}
      </AnimatePresence>
      {tauri && (
        <OnboardingModal
          open={showOnboarding}
          onDismiss={() => {
            setOnboardingDone();
            setShowOnboarding(false);
          }}
        />
      )}
      <div
        ref={shellRef}
        className="mx-auto flex w-full max-w-[320px] shrink-0 flex-col items-center gap-1 px-3 pb-3 pt-1"
      >
        {tauri && <OrbMoveHandle enabled={dragEnabled} idle={handleIdleMotion} />}
        <WindowDragStrip enabled={dragEnabled} />

        <EphemeralReply text={ephemeralText} onExpire={() => setEphemeralText(null)} />

        <ThinkingBubble phrase={thinkingPhrase} />

        <ChatDock
          open={chatOpen}
          messages={messages}
          input={input}
          onInputChange={setInput}
          onSend={onSend}
          onQuickAction={onQuickAction}
          busy={busy}
          onInputFocus={() => {
            setInputFocused(true);
            bumpActivity();
          }}
          onInputBlur={() => setInputFocused(false)}
          providerLabel={providerLabel(provider)}
          onCopyLastResponse={() => void copyLastResponse()}
          canCopyLast={!!lastAssistant}
        />

        <AnimatePresence>
          {attached && (
            <FileChip key={attached.id} name={attached.name} onDismiss={() => setAttached(null)} />
          )}
        </AnimatePresence>

        {tauri && !useOrb ? (
          <CharacterVideo
            characterId={characterId}
            onClick={() => {
              bumpActivity();
              setChatOpen((o) => !o);
            }}
            onDoubleClick={() => void parkCorner()}
            dragEnabled={dragEnabled}
            useDragHandleOnly
            onHoverChange={(v) => {
              setHoverBlob(v);
              if (v) bumpActivity();
            }}
            onVideoFailed={onVideoFailed}
          />
        ) : (
          <CompanionBody
            state={bodyState}
            dragEnabled={dragEnabled}
            orbOnly={tauri}
            useDragHandleOnly={tauri}
            onToggleChat={() => {
              bumpActivity();
              setChatOpen((o) => !o);
            }}
            onParkCorner={() => void parkCorner()}
            onHoverChange={(v) => {
              setHoverBlob(v);
              if (v) bumpActivity();
            }}
          />
        )}
      </div>
    </div>
  );
}
