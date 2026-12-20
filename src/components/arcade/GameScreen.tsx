import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/lib/motion";
import { holdScroll } from "@/lib/scroll";
import { blip } from "@/lib/blip";

const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

/**
 * A cabinet grown to fill the screen (FLIP from the cabinet's place on the page).
 * The game itself mounts once the panel has landed and leaves before it flies back.
 */
export function GameScreen({
  title,
  from,
  backTo,
  onClosed,
  children,
}: {
  title: string;
  from: DOMRect;
  /** Where the cabinet sits now, for the flight back. */
  backTo: () => DOMRect | null;
  onClosed: () => void;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const closing = useRef(false);
  const latest = useRef({ backTo, onClosed });
  latest.current = { backTo, onClosed };

  const place = (r: DOMRect) => ({
    x: r.left,
    y: r.top,
    scaleX: r.width / window.innerWidth,
    scaleY: r.height / window.innerHeight,
  });

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const tween = gsap.fromTo(
      el,
      { ...place(from), transformOrigin: "0 0" },
      {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        duration: 0.75,
        ease: "expo.inOut",
        onComplete: () => setLive(true),
      },
    );
    return () => {
      tween.kill();
    };
    // The origin is only read once, when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    const el = panel.current;
    if (closing.current || !el) return;
    closing.current = true;
    blip(300, 80);
    setLive(false);
    const back = latest.current.backTo();
    const done = () => latest.current.onClosed();
    gsap.killTweensOf(el);
    if (back) gsap.to(el, { ...place(back), duration: 0.65, ease: "expo.inOut", onComplete: done });
    else gsap.to(el, { autoAlpha: 0, duration: 0.35, onComplete: done });
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    holdScroll(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      else if (SCROLL_KEYS.has(e.key) && !(e.target instanceof HTMLButtonElement && e.key === " "))
        e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      holdScroll(false);
    };
  }, []);

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-lenis-prevent
      className="fixed inset-0 z-[72] flex touch-none flex-col border border-bone bg-background will-change-transform"
    >
      {live && (
        <>
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-bone/25 pl-5 pr-2">
            <p className="hud-text truncate text-bone">{title}</p>
            <button
              type="button"
              onClick={close}
              className="hud-text shrink-0 p-3 transition-colors duration-300 hover:text-bone"
            >
              [ X EXIT ]
            </button>
          </header>
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {children}
            <div aria-hidden className="crt-overlay absolute inset-0 z-20" />
          </div>
        </>
      )}
    </div>
  );
}
