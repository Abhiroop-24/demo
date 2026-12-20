import type Lenis from "lenis";

// The one Lenis instance, registered by SmoothScroll, for code that must move the page.
let lenis: Lenis | null = null;
const replayListeners = new Set<() => void>();

export function registerLenis(instance: Lenis | null) {
  lenis = instance;
}

/** Freeze or release page scrolling (fullscreen games). */
export function holdScroll(on: boolean) {
  if (on) lenis?.stop();
  else lenis?.start();
}

/** Move the page by whole pixels without easing (the credits roll). */
export function nudgeScroll(dy: number) {
  if (lenis) lenis.scrollTo(lenis.scroll + dy, { immediate: true, force: true });
  else window.scrollBy(0, dy);
}

const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function scrollToTop(onDone: () => void) {
  if (lenis)
    lenis.scrollTo(0, {
      duration: 3.2,
      easing: inOutCubic,
      lock: true,
      force: true,
      onComplete: onDone,
    });
  else {
    window.scrollTo(0, 0);
    onDone();
  }
}

export function onReplay(cb: () => void) {
  replayListeners.add(cb);
  return () => {
    replayListeners.delete(cb);
  };
}

/** Back to the first frame, then the hero assembles again. */
export function replayFilm() {
  scrollToTop(() => replayListeners.forEach((cb) => cb()));
}
