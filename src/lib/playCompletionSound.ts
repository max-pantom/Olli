let audioCtx: AudioContext | null = null;

/** Short pleasant “done” chime (Web Audio API, no asset file). */
export function playCompletionSound() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    const ctx = audioCtx;
    if (ctx.state === "suspended") void ctx.resume();

    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
    master.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, t0);
    osc.frequency.exponentialRampToValueAtTime(783.99, t0 + 0.08);
    osc.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.32);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(392, t0 + 0.05);
    osc2.connect(master);
    osc2.start(t0 + 0.05);
    osc2.stop(t0 + 0.28);
  } catch {
    /* ignore */
  }
}
