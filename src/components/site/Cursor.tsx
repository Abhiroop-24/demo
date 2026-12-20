import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";

const INTERACTIVE = 'a, button, [data-cursor="hover"]';

/** Red dot + lagging bone ring. Desktop only; touch keeps the native cursor. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const d = dot.current;
    const r = ring.current;
    if (!d || !r) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    document.documentElement.classList.add("has-custom-cursor");
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let scale = 1;
    let hover = false;
    let label = "";
    let shown = false;
    const l = word.current;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mx = e.clientX;
      my = e.clientY;
      if (!shown) {
        shown = true;
        rx = mx;
        ry = my;
        d.style.opacity = "1";
        r.style.opacity = "1";
      }
      const el = e.target instanceof Element ? e.target : null;
      const next = el !== null && el.closest(INTERACTIVE) !== null;
      // An element can ask the ring to carry a word, e.g. data-cursor-label="VIEW".
      const text = el?.closest<HTMLElement>("[data-cursor-label]")?.dataset["cursorLabel"] ?? "";
      if (next !== hover || text !== label) {
        hover = next;
        label = text;
        const worded = label !== "";
        r.style.backgroundColor = worded
          ? "var(--color-blood)"
          : hover
            ? "var(--color-bone)"
            : "transparent";
        r.style.borderColor = worded ? "var(--color-blood)" : "";
        r.style.mixBlendMode = worded ? "normal" : "";
        if (worded && l) l.textContent = label;
        if (l) l.style.opacity = worded ? "1" : "0";
      }
    };
    const onLeave = () => {
      shown = false;
      d.style.opacity = "0";
      r.style.opacity = "0";
      if (l) l.style.opacity = "0";
    };

    const tick = (_t: number, dt: number) => {
      const k = 1 - Math.pow(1 - 0.16, dt / 16.667);
      rx += (mx - rx) * k;
      ry += (my - ry) * k;
      scale += ((label ? 2.2 : hover ? 1.9 : 1) - scale) * k;
      d.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;
      if (l) l.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, []);

  // No shared wrapper: the ring must blend with the page itself to invert it.
  return (
    <>
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[100] size-9 border border-bone opacity-0 mix-blend-difference transition-[background-color,opacity] duration-300 will-change-transform"
        style={{ borderRadius: "50%" }}
      />
      <span
        ref={word}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[102] font-mono text-[9px] uppercase leading-none tracking-[0.18em] text-bone opacity-0 transition-opacity duration-300 will-change-transform"
      />
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[101] size-1.5 bg-blood opacity-0 will-change-transform"
        style={{ borderRadius: "50%" }}
      />
    </>
  );
}
