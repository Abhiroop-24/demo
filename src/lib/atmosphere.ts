/**
 * Page-wide mood. Each reel tweens only its own channel (0..1) and calls
 * applyAtmosphere(); the mix is computed here, so reels never fight over
 * one value and the result does not depend on which tween rendered last.
 */
export const atmosphere = {
  /** Reel 04 entering: colour drains. */
  grayIn: 0,
  /** Reel 05, the "hey": colour comes back. */
  colourBack: 0,
  /** Reel 04 entering: TV static rises. */
  staticIn: 0,
  /** Reel 04 leaving: static settles to a murmur. */
  staticOut: 0,
  /** Reel 06 entering: the page turns to paper. */
  paperIn: 0,
  /** Reel 06 leaving: back to black. */
  paperOut: 0,
};

const STATIC_PEAK = 0.25;

type Layers = { gray: HTMLElement; noise: HTMLElement };
let layers: Layers | null = null;

export function registerAtmosphere(next: Layers | null) {
  layers = next;
  applyAtmosphere();
}

export function staticLevel() {
  return (
    STATIC_PEAK *
    atmosphere.staticIn *
    (1 - 0.55 * atmosphere.staticOut) *
    (1 - atmosphere.colourBack)
  );
}

export function applyAtmosphere() {
  if (typeof document === "undefined") return;
  const gray = atmosphere.grayIn * (1 - atmosphere.colourBack);
  const paper = atmosphere.paperIn * (1 - atmosphere.paperOut);

  if (layers) {
    const on = gray > 0.004;
    const filter = on ? `grayscale(${gray.toFixed(3)})` : "none";
    layers.gray.style.display = on ? "block" : "none";
    layers.gray.style.setProperty("backdrop-filter", filter);
    layers.gray.style.setProperty("-webkit-backdrop-filter", filter);
    layers.noise.style.opacity = staticLevel().toFixed(3);
  }

  const root = document.documentElement.style;
  if (paper > 0.002) {
    const pct = (paper * 100).toFixed(2);
    root.setProperty("--background", `color-mix(in oklab, var(--paper) ${pct}%, var(--ink))`);
    root.setProperty("--foreground", `color-mix(in oklab, var(--ink) ${pct}%, var(--bone))`);
    // The dark vignette would make paper look dirty, so it eases off with it.
    root.setProperty("--vignette", `${(55 - 39 * paper).toFixed(1)}%`);
  } else {
    root.removeProperty("--background");
    root.removeProperty("--foreground");
    root.removeProperty("--vignette");
  }
}
