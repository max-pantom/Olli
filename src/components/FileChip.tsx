import { motion } from "framer-motion";

type Props = {
  name: string;
  onDismiss: () => void;
};

export function FileChip({ name, onDismiss }: Props) {
  return (
    <motion.div
      data-olli-interactive
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="pointer-events-auto mb-2 flex max-w-[280px] shrink-0 cursor-default items-center gap-2 rounded-full border border-[var(--color-olli-body)]/35 bg-[var(--color-olli-core)]/25 py-1.5 pl-3 pr-1.5 backdrop-blur-md"
    >
      <span className="text-sm" aria-hidden>
        📎
      </span>
      <span className="min-w-0 flex-1 truncate font-display text-[11px] font-semibold text-white/90">{name}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white/50 hover:bg-white/10 hover:text-white"
        aria-label="Remove attachment"
      >
        ✕
      </button>
    </motion.div>
  );
}
