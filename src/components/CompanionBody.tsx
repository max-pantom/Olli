import { motion, useReducedMotion } from "framer-motion";
import type { OlliState } from "../types/olli";
import { isTauriRuntime } from "../lib/tauriEnv";
import { useTauriOrbDrag } from "../hooks/useTauriOrbDrag";

type Props = {
  state: OlliState;
  onToggleChat: () => void;
  onParkCorner: () => void;
  onHoverChange: (v: boolean) => void;
  dragEnabled?: boolean;
  /** Orb-only window: hide caption under the circle. */
  orbOnly?: boolean;
  /**
   * When true (Tauri + handle bar): dragging the orb body does not move the window unless ⌘/Ctrl is held.
   */
  useDragHandleOnly?: boolean;
};

export function CompanionBody({
  state,
  onToggleChat,
  onParkCorner,
  onHoverChange,
  dragEnabled = true,
  orbOnly = false,
  useDragHandleOnly = false,
}: Props) {
  const reduceMotion = useReducedMotion();
  const { onPointerDown, onClick, onDoubleClick } = useTauriOrbDrag({
    onTap: onToggleChat,
    onDoubleTap: onParkCorner,
    enabled: dragEnabled,
    allowThresholdDrag: !(isTauriRuntime() && useDragHandleOnly),
  });

  const idleFloat = reduceMotion
    ? {}
    : {
        y: [0, -5, 0],
        rotate: [0, 1.5, -1.5, 0],
      };

  const sleepingFloat = reduceMotion
    ? {}
    : {
        y: [0, -2, 0],
        rotate: [0, 0.5, -0.5, 0],
      };

  const thinkingOrbit = reduceMotion
    ? {}
    : {
        rotate: [0, 360],
        scale: [1, 1.04, 1],
      };

  const isThinking = state === "thinking";
  const isReceiving = state === "receiving";
  const isResponding = state === "responding";
  const isSleeping = state === "sleeping";
  const isHover = state === "hover";
  const isListening = state === "listening";

  const animate =
    isThinking ? thinkingOrbit : isSleeping ? sleepingFloat : idleFloat;

  const transition = isThinking
    ? { duration: 6, repeat: Infinity, ease: "linear" as const }
    : isSleeping
      ? { duration: 5.5, repeat: Infinity, ease: "easeInOut" as const }
      : { duration: 4.5, repeat: Infinity, ease: "easeInOut" as const };

  const subtitle = () => {
    if (isReceiving) return "Ooh, something’s coming…";
    if (isThinking) return "Thinking…";
    if (isResponding) return "Here you go!";
    if (isListening) return "I’m listening…";
    if (isSleeping) return "Zzz… nudge me";
    if (isHover) return "Hi there";
    if (dragEnabled && isTauriRuntime() && useDragHandleOnly) {
      return "Use the bar above to move · click to chat · ⌘⇧O hides";
    }
    return dragEnabled
      ? "Drag the canvas to move · click to chat · ⌘⇧O hides"
      : "Click to chat · double-click to tuck away · ⌘⇧O hides";
  };

  return (
    <div
      className="pointer-events-auto flex shrink-0 flex-col items-center gap-1"
      data-olli-interactive
    >
      <motion.button
        type="button"
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        className={`relative flex h-[104px] w-[104px] items-center justify-center rounded-full bg-gradient-to-br from-[var(--color-olli-body)] via-[var(--color-olli-glow)] to-[var(--color-olli-core)] shadow-[0_0_32px_rgba(124,156,255,0.45)] outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
          isTauriRuntime() && dragEnabled && !useDragHandleOnly
            ? "cursor-grab active:cursor-grabbing"
            : "cursor-pointer"
        }`}
        aria-label={
          dragEnabled && isTauriRuntime() && useDragHandleOnly
            ? "Click to chat. Double-click to tuck into the corner. Use the bar above to move the window, or ⌘ or Ctrl while dragging here."
            : dragEnabled
              ? "Drag to move this canvas. Click to chat. Double-click to tuck into the corner."
              : "Click to chat. Double-click to tuck into the corner."
        }
        animate={animate}
        transition={transition}
        whileHover={{ scale: isThinking ? 1.02 : 1.06 }}
        whileTap={{ scale: 0.96 }}
      >
        <span
          className="pointer-events-none absolute inset-3 rounded-full bg-white/25 blur-md"
          aria-hidden
        />
        <motion.span
          className="relative z-[1] font-display text-xl font-bold tracking-tight text-white drop-shadow-sm"
          animate={
            isReceiving || isResponding
              ? { scale: [1, 1.1, 1] }
              : isSleeping
                ? { opacity: [0.75, 1, 0.75] }
                : { scale: 1 }
          }
          transition={{
            duration: isSleeping ? 3 : 1.1,
            repeat: isSleeping || isReceiving ? Infinity : isResponding ? 2 : 0,
          }}
        >
          Olli
        </motion.span>
      </motion.button>
      {!orbOnly && (
        <p className="pointer-events-none max-w-[220px] text-center font-display text-[11px] font-semibold tracking-wide text-white/55">
          {subtitle()}
        </p>
      )}
    </div>
  );
}
