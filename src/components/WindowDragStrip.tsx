import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauriRuntime } from "../lib/tauriEnv";

/** Small hit target to move the window — keeps the rest of the UI on a normal cursor. */
export function WindowDragStrip({ enabled = true }: { enabled?: boolean }) {
  return (
    <div
      data-olli-interactive
      className={`mb-1.5 flex h-5 w-full max-w-[300px] shrink-0 items-center justify-center gap-1 rounded-full border border-white/10 bg-white/5 ${
        enabled ? "cursor-grab active:cursor-grabbing" : "cursor-default opacity-45"
      }`}
      title={enabled ? "Drag to move Olli (or ⌘-drag the orb)" : "Window dragging is disabled"}
      onMouseDown={(e) => {
        if (!enabled) return;
        if (e.button !== 0) return;
        e.preventDefault();
        if (isTauriRuntime()) void getCurrentWindow().startDragging();
      }}
    >
      <span className="h-0.5 w-8 rounded-full bg-white/25" aria-hidden />
    </div>
  );
}
