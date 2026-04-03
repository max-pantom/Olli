import { useEffect, useRef, type RefObject } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { LogicalSize, PhysicalPosition } from "@tauri-apps/api/dpi";
import { isTauriRuntime } from "../lib/tauriEnv";

const PANEL = {
  MIN_W: 260,
  MIN_H: 130,
  MAX_W: 520,
  MAX_H: 1200,
  PAD_W: 20,
  PAD_H: 36,
} as const;

/** Extra logical px so box-shadow isn’t clipped (shell rect ignores descendant shadows). */
const ORB = {
  MIN_W: 132,
  MIN_H: 132,
  MAX_W: 208,
  MAX_H: 208,
  PAD_W: 56,
  PAD_H: 56,
} as const;

/**
 * Shrink the native window to the measured UI shell so we don't own a huge invisible hit-box
 * (Raycast-style: bounds hug the palette, not the full screen).
 */
export function useOlliWindowFit(
  shellRef: RefObject<HTMLElement | null>,
  deps: unknown[],
  variant: "panel" | "orb" = "panel",
) {
  const raf = useRef<number | null>(null);
  const lastApplied = useRef<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    const el = shellRef.current;
    if (!el) return;

    const { MIN_W, MIN_H, MAX_W, MAX_H, PAD_W, PAD_H } =
      variant === "orb" ? ORB : PANEL;

    const apply = () => {
      raf.current = null;
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      const mx = parseFloat(cs.marginLeft) + parseFloat(cs.marginRight) || 0;
      const my = parseFloat(cs.marginTop) + parseFloat(cs.marginBottom) || 0;
      // getBoundingClientRect() follows the *current* (possibly clipped) window; scroll sizes
      // follow full laid-out content so we don’t lock into an under-sized feedback loop.
      const contentW = Math.max(rect.width, el.scrollWidth, el.offsetWidth);
      const contentH = Math.max(rect.height, el.scrollHeight, el.offsetHeight);
      let w = Math.ceil(contentW + mx + PAD_W);
      let h = Math.ceil(contentH + my + PAD_H);
      w = Math.min(MAX_W, Math.max(MIN_W, w));
      h = Math.min(MAX_H, Math.max(MIN_H, h));

      const prev = lastApplied.current;
      if (prev && Math.abs(w - prev.w) < 2 && Math.abs(h - prev.h) < 2) return;
      lastApplied.current = { w, h };

      void (async () => {
        try {
          const win = getCurrentWindow();
          const beforeOuter = await win.outerSize();
          const beforePos = await win.outerPosition();
          await win.setSize(new LogicalSize(w, h));
          const afterOuter = await win.outerSize();
          const dy = beforeOuter.height - afterOuter.height;
          if (dy !== 0) {
            await win.setPosition(new PhysicalPosition(beforePos.x, beforePos.y + dy));
          }
        } catch {
          /* ignore */
        }
      })();
    };

    const schedule = () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(apply);
    };

    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps array is intentional
  }, deps);
}
