import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { isTauriRuntime } from "../lib/tauriEnv";
import { useTauriOrbDrag } from "../hooks/useTauriOrbDrag";

type Props = {
  characterId: string;
  onClick: () => void;
  onDoubleClick: () => void;
  onHoverChange: (v: boolean) => void;
  onVideoFailed: () => void;
  dragEnabled?: boolean;
  /** Tauri: move via top bar; body drag only with ⌘/Ctrl. */
  useDragHandleOnly?: boolean;
};

/**
 * Transparent HEVC: place `sprite.mov` / `buddy.mov` under `public/characters/` (macOS WebKit supports hvc1 in MP4/MOV).
 */
export function CharacterVideo({
  characterId,
  onClick: onChatToggle,
  onDoubleClick: onPark,
  onHoverChange,
  onVideoFailed,
  dragEnabled = true,
  useDragHandleOnly = false,
}: Props) {
  const [videoDead, setVideoDead] = useState(false);
  const { onPointerDown, onClick, onDoubleClick } = useTauriOrbDrag({
    onTap: onChatToggle,
    onDoubleTap: onPark,
    enabled: dragEnabled,
    allowThresholdDrag: !(isTauriRuntime() && useDragHandleOnly),
  });

  const onVideoError = useCallback(() => {
    setVideoDead(true);
    onVideoFailed();
  }, [onVideoFailed]);

  const base = `/characters/${characterId}`;

  return (
    <div
      className="pointer-events-auto flex shrink-0 flex-col items-center"
      data-olli-interactive
    >
      <motion.button
        type="button"
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        className={`relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-full shadow-[0_0_28px_rgba(124,156,255,0.4)] outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
          isTauriRuntime() && dragEnabled && !useDragHandleOnly
            ? "cursor-grab active:cursor-grabbing"
            : "cursor-pointer"
        }`}
        aria-label={
          dragEnabled && isTauriRuntime() && useDragHandleOnly
            ? "Click to chat. Double-click to tuck into the corner. Use the bar above to move, or ⌘ or Ctrl while dragging here."
            : dragEnabled
              ? "Drag to move this canvas. Click to chat. Double-click to tuck into the corner."
              : "Click to chat. Double-click to tuck into the corner."
        }
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
      >
        {/* Gradient fallback so the window is never empty if HEVC fails or is missing */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[var(--color-olli-body)] via-[var(--color-olli-glow)] to-[var(--color-olli-core)]"
          aria-hidden
        />
        {!videoDead && (
          <video
            className="relative z-[1] h-full w-full object-cover"
            autoPlay
            playsInline
            muted
            loop
            onError={onVideoError}
          >
            <source src={`${base}.mov`} type='video/mp4; codecs="hvc1"' />
            <source src={`${base}.mov`} type="video/quicktime" />
            <source src={`${base}.mp4`} type="video/mp4" />
          </video>
        )}
        {videoDead && (
          <span className="relative z-[1] font-display text-xl font-bold tracking-tight text-white drop-shadow-sm">
            Olli
          </span>
        )}
      </motion.button>
    </div>
  );
}
