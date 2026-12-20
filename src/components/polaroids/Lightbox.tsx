import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import type { Polaroid } from "@/lib/polaroids";
import { PolaroidFrame } from "./PolaroidFrame";

export type Origin = { rect: DOMRect; rotation: number };

const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);
const pad = (n: number) => String(n).padStart(2, "0");
const cx = (r: DOMRect) => r.left + r.width / 2;
const cy = (r: DOMRect) => r.top + r.height / 2;

/**
 * A polaroid, large, on paper. It flies in from where it sat on the track and
 * flies back there on close. Esc or a click closes; the arrow keys step.
 */
export function Lightbox({
  photos,
  index,
  origin,
  originOf,
  onIndex,
  onClose,
}: {
  photos: readonly Polaroid[];
  index: number;
  origin: Origin;
  /** Where that polaroid sits on the page right now, or null when off-screen. */
  originOf: (index: number) => Origin | null;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const meta = useRef<HTMLParagraphElement>(null);
  const home = useRef<DOMRect | null>(null);
  const closing = useRef(false);
  const previous = useRef(index);
  const live = useRef({ index, originOf, onIndex, onClose });
  live.current = { index, originOf, onIndex, onClose };

  const close = () => {
    const el = card.current;
    if (closing.current || !el) return;
    closing.current = true;
    const done = () => live.current.onClose();
    gsap.killTweensOf(el);
    gsap.to([bg.current, meta.current], { autoAlpha: 0, duration: 0.45, ease: "power2.out" });
    const back = live.current.originOf(live.current.index);
    const at = home.current;
    if (back && at) {
      gsap.to(el, {
        x: cx(back.rect) - cx(at),
        y: cy(back.rect) - cy(at),
        scale: back.rect.width / at.width,
        rotation: back.rotation,
        autoAlpha: 1,
        duration: 0.65,
        ease: "expo.inOut",
        onComplete: done,
      });
    } else {
      gsap.to(el, {
        autoAlpha: 0,
        scale: 0.94,
        duration: 0.4,
        ease: "power2.out",
        onComplete: done,
      });
    }
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  // Fly in from the track (FLIP: measure the resting place, start from the origin).
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const at = el.getBoundingClientRect();
    home.current = at;
    gsap.fromTo(bg.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power2.out" });
    gsap.fromTo(meta.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: 0.45 });
    gsap.fromTo(
      el,
      {
        x: cx(origin.rect) - cx(at),
        y: cy(origin.rect) - cy(at),
        scale: origin.rect.width / at.width,
        rotation: origin.rotation,
      },
      { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.95, ease: "expo.out" },
    );
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    root.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
    // Runs once: later index changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stepping with the arrow keys slides the next print in.
  useEffect(() => {
    const el = card.current;
    if (!el || previous.current === index) return;
    const dir = index > previous.current ? 1 : -1;
    previous.current = index;
    if (closing.current) return;
    gsap.fromTo(
      el,
      { x: dir * 80, y: 0, scale: 1, rotation: dir * 2.5, autoAlpha: 0 },
      { x: 0, rotation: 0, autoAlpha: 1, duration: 0.6, ease: "expo.out", overwrite: true },
    );
  }, [index]);

  useEffect(() => {
    const el = root.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (closing.current) return;
        const step = e.key === "ArrowRight" ? 1 : -1;
        live.current.onIndex((live.current.index + step + photos.length) % photos.length);
      } else if (SCROLL_KEYS.has(e.key)) {
        e.preventDefault();
      }
    };
    // The page behind must not scroll while a print is open.
    const block = (e: Event) => e.preventDefault();
    window.addEventListener("keydown", onKey);
    el?.addEventListener("wheel", block, { passive: false });
    el?.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      el?.removeEventListener("wheel", block);
      el?.removeEventListener("touchmove", block);
    };
  }, [photos.length]);

  const photo = photos[index];
  if (!photo) return null;

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${photos.length}: ${photo.caption}`}
      tabIndex={-1}
      data-lenis-prevent
      data-cursor-label="CLOSE"
      onClick={close}
      className="fixed inset-0 z-[65] flex items-center justify-center outline-hidden [--pw:min(60svh,84vw)]"
    >
      <div ref={bg} className="absolute inset-0 bg-paper" />
      <div ref={card} className="relative will-change-transform">
        <PolaroidFrame key={photo.id} photo={photo} captionSize="calc(var(--pw) * 0.078)" eager />
      </div>
      <p
        ref={meta}
        className="hud-text absolute inset-x-0 bottom-14 text-center tabular-nums md:bottom-6"
      >
        {pad(index + 1)} / {pad(photos.length)} — ← → · ESC
      </p>
    </div>
  );
}
