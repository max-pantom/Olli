import { motion, useReducedMotion } from "framer-motion";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauriRuntime } from "../lib/tauriEnv";

/**
 * Raycast-style mini bar: drag here to move the orb window (not the character body).
 * Subtle motion while idle so it feels “alive” without moving the native window.
 */
export function OrbMoveHandle({ enabled = true, idle = true }: { enabled?: boolean; idle?: boolean }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      data-olli-interactive
      className={`flex h-4 w-[52px] shrink-0 cursor-grab items-center justify-center rounded-full border border-white/12 bg-white/[0.07] shadow-[0_2px_12px_rgba(0,0,0,0.25)] backdrop-blur-sm active:cursor-grabbing ${
        enabled ? "" : "cursor-default opacity-40"
      }`}
      title={
        enabled
          ? "Drag to move Olli · ⌘ or Ctrl + drag on Olli also works"
          : "Window dragging is off (Settings)"
      }
      role="presentation"
      aria-hidden
      onPointerDown={(e) => {
        if (!enabled || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        if (isTauriRuntime()) void getCurrentWindow().startDragging();
      }}
      animate={
        reduceMotion || !idle || !enabled
          ? undefined
          : {
              y: [0, -3, 0, 2, 0],
              opacity: [0.72, 0.95, 0.8, 1, 0.72],
            }
      }
      transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <span className="h-0.5 w-7 rounded-full bg-white/30" />
    </motion.div>
  );
}
