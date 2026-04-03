import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { OlliMessage } from "../types/olli";

type Props = {
  open: boolean;
  messages: OlliMessage[];
  input: string;
  onInputChange: (v: string) => void;
  onSend: () => void;
  onQuickAction: (label: string) => void;
  busy: boolean;
  onInputFocus: () => void;
  onInputBlur: () => void;
  providerLabel: string;
  onCopyLastResponse: () => void;
  canCopyLast: boolean;
};

const QUICK = ["Summarize", "Explain this", "What’s wrong?", "Make it shorter"];

export function ChatDock({
  open,
  messages,
  input,
  onInputChange,
  onSend,
  onQuickAction,
  busy,
  onInputFocus,
  onInputBlur,
  providerLabel,
  onCopyLastResponse,
  canCopyLast,
}: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  const trimmed = input.trim();
  /** Slash commands (/help, /clear, …) must work even while the model is busy; only block normal sends. */
  const sendDisabled = !trimmed || (busy && !trimmed.startsWith("/"));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-olli-interactive
          initial={{ opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="olli-terminal pointer-events-auto relative mb-2 w-full max-w-[300px] shrink-0 cursor-default overflow-hidden rounded-xl border border-[var(--terminal-border)] bg-[var(--terminal-surface)] pb-2 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          <div className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-[var(--terminal-border)] bg-[var(--terminal-surface)]" />

          <div className="relative flex items-start justify-between gap-2 border-b border-[var(--terminal-border)] px-3 py-2">
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold tracking-wide text-[var(--terminal-fg)]">
                olli@canvas ~ <span className="text-[var(--terminal-accent)]">$ chat</span>
              </p>
              <p className="truncate font-mono text-[9px] text-[var(--terminal-muted)]">
                model: {providerLabel} · /clear · /copy · /help
              </p>
            </div>
            <button
              type="button"
              disabled={!canCopyLast || busy}
              onClick={onCopyLastResponse}
              title="Copy last assistant message"
              className="shrink-0 rounded-lg border border-[var(--terminal-border)] bg-black/20 px-2 py-1 font-mono text-[9px] font-semibold text-[var(--terminal-accent)] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
            >
              Copy last
            </button>
          </div>

          <div className="relative max-h-[min(52vh,320px)] space-y-2 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-relaxed">
            {messages.length === 0 && (
              <p className="text-[var(--terminal-muted)]">
                <span className="text-[var(--terminal-accent)]">→</span> Type a message or use slash
                commands. Drop a text file on the panel to attach.
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`whitespace-pre-wrap rounded-lg px-2.5 py-1.5 ${
                  m.role === "user"
                    ? "ml-4 border border-[var(--terminal-border)] bg-[var(--terminal-user-bg)] text-[var(--terminal-fg)]"
                    : "mr-2 border border-[var(--terminal-border)] bg-[var(--terminal-assistant-bg)] text-[var(--terminal-fg)]"
                }`}
              >
                {m.role === "user" ? (
                  <>
                    <span className="select-none text-[var(--terminal-accent)]">$ </span>
                    {m.content}
                  </>
                ) : (
                  m.content
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="relative flex flex-wrap gap-1 border-t border-[var(--terminal-border)] px-2 py-1.5">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                disabled={busy}
                onClick={() => onQuickAction(q)}
                className="rounded-md border border-[var(--terminal-border)] bg-black/15 px-2 py-0.5 font-mono text-[8px] font-semibold text-[var(--terminal-muted)] transition hover:border-[var(--terminal-accent)]/50 hover:text-[var(--terminal-fg)] disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="relative flex gap-1.5 border-t border-[var(--terminal-border)] p-2"
            onSubmit={(e) => {
              e.preventDefault();
              onSend();
            }}
          >
            <input
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onFocus={onInputFocus}
              onBlur={onInputBlur}
              placeholder="Message…  (/help)"
              className="min-w-0 flex-1 rounded-lg border border-[var(--terminal-border)] bg-black/30 px-2.5 py-2 font-mono text-[11px] text-[var(--terminal-fg)] placeholder:text-[var(--terminal-muted)] outline-none focus:border-[var(--terminal-accent)]/70"
            />
            <button
              type="submit"
              disabled={sendDisabled}
              className="shrink-0 rounded-lg border border-[var(--terminal-accent)]/40 bg-[var(--terminal-accent)]/15 px-2.5 py-2 font-mono text-[10px] font-bold tracking-wide text-[var(--terminal-accent)] shadow-inner disabled:opacity-40"
            >
              RUN
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
