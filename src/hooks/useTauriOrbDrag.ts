import { useCallback, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauriRuntime } from "../lib/tauriEnv";

/** Past this (≈9px) we treat as a window drag; smaller = fewer mistaken drags when “clicking”. */
const DRAG_THRESHOLD_SQ = 81;

type Options = {
  onTap: () => void;
  onDoubleTap: () => void;
  enabled?: boolean;
  /**
   * When false, dragging the orb body won’t start a move unless ⌘/Ctrl is held (use a drag handle instead).
   * @default true
   */
  allowThresholdDrag?: boolean;
  /** Delay before firing tap (allows double-click to cancel). */
  clickDelayMs?: number;
};

/**
 * Tauri frameless window: optional drag-from-body after a short pointer move;
 * quick tap still opens chat. ⌘/Ctrl + down-drag moves immediately (no threshold).
 */
export function useTauriOrbDrag({
  onTap,
  onDoubleTap,
  enabled = true,
  allowThresholdDrag = true,
  clickDelayMs = 240,
}: Options) {
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerRef = useRef({
    down: false,
    x: 0,
    y: 0,
    dragStarted: false,
  });
  const suppressNextClick = useRef(false);

  const clearClickTimer = useCallback(() => {
    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!isTauriRuntime() || e.button !== 0 || !enabled) return;

      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        clearClickTimer();
        void getCurrentWindow().startDragging();
        return;
      }

      pointerRef.current = {
        down: true,
        x: e.clientX,
        y: e.clientY,
        dragStarted: false,
      };
      suppressNextClick.current = false;

      const onMove = (ev: PointerEvent) => {
        if (!allowThresholdDrag || !pointerRef.current.down || pointerRef.current.dragStarted) return;
        const dx = ev.clientX - pointerRef.current.x;
        const dy = ev.clientY - pointerRef.current.y;
        if (dx * dx + dy * dy >= DRAG_THRESHOLD_SQ) {
          pointerRef.current.dragStarted = true;
          suppressNextClick.current = true;
          clearClickTimer();
          void getCurrentWindow().startDragging();
        }
      };

      const onUp = () => {
        pointerRef.current.down = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [allowThresholdDrag, clearClickTimer, enabled],
  );

  const onClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (e.metaKey || e.ctrlKey) return;
      if (suppressNextClick.current) {
        suppressNextClick.current = false;
        return;
      }
      clearClickTimer();
      clickTimer.current = setTimeout(() => {
        onTap();
        clickTimer.current = null;
      }, clickDelayMs);
    },
    [clickDelayMs, clearClickTimer, onTap],
  );

  const onDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      clearClickTimer();
      onDoubleTap();
    },
    [clearClickTimer, onDoubleTap],
  );

  return { onPointerDown, onClick, onDoubleClick };
}
