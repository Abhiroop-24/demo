// The script of the opening gate, kept free of DOM so it can be tested.

export const TERMINAL_LINES = [
  "> hi archu.",
  "> I made you something.",
  "> but first, one question.",
] as const;

export const GATE_HEADLINE = ["Do you love me,", "Archu?"] as const;

const YES_TEASES = [
  "too slow, Bujji.",
  "hmm. say it like you mean it.",
  "okay okay. last chance, Bangaram.",
] as const;

const YES_SURRENDER = "fine. it's yours.";

const NO_LABELS = ["are you sure?", "really?", "Archana.", "wrong button."] as const;

/** What YES does on its nth approach (1-based): it runs three times, then gives in. */
export function yesAttempt(n: number): { dodge: boolean; line: string } {
  const tease = YES_TEASES[n - 1];
  if (tease !== undefined) return { dodge: true, line: tease };
  return { dodge: false, line: YES_SURRENDER };
}

/** State of the buttons after NO has been hovered or clicked `count` times. */
export function noState(count: number): {
  label: string;
  actsAsYes: boolean;
  noScale: number;
  yesScale: number;
} {
  const shrinks = Math.min(Math.max(count, 0), NO_LABELS.length);
  const yesScale = 1 + 0.1 * shrinks;
  if (count > NO_LABELS.length) {
    return { label: "YES", actsAsYes: true, noScale: 1, yesScale };
  }
  return {
    label: NO_LABELS[count - 1] ?? "NO",
    actsAsYes: false,
    noScale: Math.pow(0.85, shrinks),
    yesScale,
  };
}
