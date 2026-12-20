import { isSoundOn } from "@/lib/audio";

let ctx: AudioContext | null = null;

/** A short square-wave beep. Silent when the SOUND toggle is off or audio is unavailable. */
export function blip(freq = 660, ms = 70, delayMs = 0, type: OscillatorType = "square") {
  if (typeof window === "undefined" || !isSoundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + delayMs / 1000;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
  } catch {
    /* silent */
  }
}

/** A few beeps in a row. */
export function jingle(notes: readonly number[], stepMs = 95) {
  notes.forEach((f, i) => blip(f, 120, i * stepMs));
}
