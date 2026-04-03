import { AnimatePresence, motion } from "framer-motion";

type Props = {
  phrase: string | null;
};

export function ThinkingBubble({ phrase }: Props) {
  return (
    <AnimatePresence>
      {phrase && (
        <motion.div
          key={phrase}
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="pointer-events-none mb-1 max-w-[280px] rounded-2xl border border-[var(--color-olli-border)] bg-[var(--thinking-bubble-bg)] px-3 py-2 text-center font-display text-[11px] font-semibold leading-snug text-[var(--thinking-bubble-fg)] shadow-lg backdrop-blur-md"
        >
          <span className="opacity-90">{phrase}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
