import { motion, AnimatePresence } from "framer-motion";

type Props = {
  open: boolean;
  onDismiss: () => void;
};

export function OnboardingModal({ open, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onDismiss}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="olli-onboard-title"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="max-w-[min(92vw,340px)] cursor-default rounded-2xl border border-[var(--color-olli-border)] bg-[var(--color-olli-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            data-olli-interactive
          >
            <h2
              id="olli-onboard-title"
              className="font-display text-lg font-bold text-[var(--terminal-fg)]"
            >
              Hey, I’m Olli
            </h2>
            <button
              type="button"
              onClick={onDismiss}
              className="mt-5 w-full rounded-xl bg-gradient-to-br from-[var(--color-olli-body)] to-[var(--color-olli-core)] py-2.5 font-display text-sm font-bold text-white shadow-lg"
            >
              Let’s go
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
