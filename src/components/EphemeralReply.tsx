import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  text: string | null;
  onExpire: () => void;
  ttlMs?: number;
};

/** Short-lived speech bubble so Olli doesn’t feel like a scrolling chat app. */
export function EphemeralReply({ text, onExpire, ttlMs = 14000 }: Props) {
  useEffect(() => {
    if (!text) return;
    const t = window.setTimeout(onExpire, ttlMs);
    return () => window.clearTimeout(t);
  }, [text, onExpire, ttlMs]);

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={text.slice(0, 40)}
          data-olli-interactive
          initial={{ opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          className="pointer-events-auto relative mb-2 max-w-[300px] shrink-0 cursor-default rounded-2xl rounded-br-md border border-white/12 bg-black/55 px-3 py-2.5 text-xs leading-relaxed text-white/92 shadow-lg backdrop-blur-md"
        >
          <span className="pointer-events-none absolute -bottom-1.5 right-6 h-3 w-3 rotate-45 border-b border-r border-white/10 bg-black/55" />
          <p className="relative z-[1] whitespace-pre-wrap">{text}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
