import { useEffect, useRef, useState } from "react";
import cutout from "@/assets/hero-cutout.png";
import full from "@/assets/hero-full.jpg";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { onReplay } from "@/lib/scroll";
import { AsciiPortrait } from "@/components/hero/asciiPortrait";

const NAME = "Archana";

/** Section 1. Her portrait as live digits. `active` flips when the gate lifts. */
export function Hero({ active }: { active: boolean }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const ghostImg = useRef<HTMLImageElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const engine = useRef<AsciiPortrait | null>(null);
  const startRef = useRef<(() => void) | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  // The digit portrait and everything that touches it.
  useEffect(() => {
    const el = canvas.current;
    const host = stage.current;
    if (!el || !host) return;
    let portrait: AsciiPortrait;
    try {
      portrait = new AsciiPortrait(el, cutout);
    } catch {
      return;
    }
    engine.current = portrait;

    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return [cx - r.left, cy - r.top] as const;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const [x, y] = local(e.clientX, e.clientY);
      portrait.pointer(x, y);
    };
    const onPointerLeave = () => portrait.pointerOut();
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const [x, y] = local(t.clientX, t.clientY);
      portrait.pointer(x, y);
    };
    const onTouchEnd = () => portrait.pointerOut();
    const onClick = (e: MouseEvent) => {
      const [x, y] = local(e.clientX, e.clientY);
      portrait.shockwave(x, y);
    };

    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("touchstart", onTouch, { passive: true });
    host.addEventListener("touchmove", onTouch, { passive: true });
    host.addEventListener("touchend", onTouchEnd);
    host.addEventListener("touchcancel", onTouchEnd);
    host.addEventListener("click", onClick);

    let resizeTimer = 0;
    let lastW = host.clientWidth;
    let lastH = host.clientHeight;
    const ro = new ResizeObserver(() => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      // Ignore the small height changes of a phone's collapsing address bar.
      if (w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w;
      lastH = h;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => portrait.resize(), 180);
    });
    ro.observe(host);

    let started = false;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (started) portrait.setRunning(visible);
    });
    io.observe(host);
    startRef.current = () => {
      started = true;
      portrait.start(450);
      if (!visible) portrait.setRunning(false);
    };
    if (activeRef.current) startRef.current();

    return () => {
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("touchstart", onTouch);
      host.removeEventListener("touchmove", onTouch);
      host.removeEventListener("touchend", onTouchEnd);
      host.removeEventListener("touchcancel", onTouchEnd);
      host.removeEventListener("click", onClick);
      portrait.destroy();
      engine.current = null;
      startRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (active) startRef.current?.();
  }, [active]);

  // The end credits can ask for the opening again.
  const [take, setTake] = useState(0);
  useEffect(
    () =>
      onReplay(() => {
        engine.current?.replay(150);
        setTake((t) => t + 1);
      }),
    [],
  );

  // Ghost background + scroll-out, both independent of the gate.
  useGSAP(
    () => {
      gsap.fromTo(
        ghostImg.current,
        { scale: 1 },
        { scale: 1.08, duration: 20, ease: "sine.inOut", yoyo: true, repeat: -1 },
      );

      ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => engine.current?.setScroll(self.progress),
      });

      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        })
        .to(copy.current, { y: -160, filter: "blur(8px)", autoAlpha: 0, duration: 1 }, 0)
        .to(cue.current, { autoAlpha: 0, duration: 0.25 }, 0)
        .to(ghost.current, { autoAlpha: 0, duration: 1 }, 0);
    },
    { scope: section },
  );

  // Titles arrive once her face has assembled.
  useGSAP(
    () => {
      if (!active) return;
      gsap
        .timeline({ delay: 2.9 })
        .to("[data-hero-label]", { autoAlpha: 1, x: 0, duration: 1.1, ease: "expo.out" }, 0)
        .to("[data-hero-rule]", { scaleX: 1, duration: 1.1, ease: "expo.out" }, 0)
        .fromTo(
          "[data-hero-letter]",
          { yPercent: 112, y: 0 },
          { yPercent: 0, duration: 1.5, stagger: 0.07, ease: "expo.out" },
          0.15,
        )
        .fromTo(
          "[data-hero-sub]",
          { yPercent: 115, y: 0 },
          { yPercent: 0, duration: 1.3, ease: "expo.out" },
          0.85,
        )
        .to(cue.current, { opacity: 1, duration: 1.2, ease: "power2.out" }, 1.2);
    },
    { scope: section, dependencies: [active, take] },
  );

  return (
    <section ref={section} data-reel="1" className="relative h-[190svh] bg-background">
      <div ref={stage} className="sticky top-0 h-svh w-full overflow-hidden">
        {/* The original photo, kept as a ghost behind the digits. */}
        <div ref={ghost} aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 overflow-hidden opacity-[0.12]">
            <img
              ref={ghostImg}
              src={full}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="size-full object-cover blur-[2px] grayscale will-change-transform"
            />
            <div className="absolute inset-0 bg-blood mix-blend-multiply" />
          </div>
        </div>

        <canvas
          ref={canvas}
          role="img"
          aria-label="Portrait of Archana in profile, drawn in shifting digits"
          className="absolute inset-0 size-full"
        />

        <div
          ref={copy}
          className="pointer-events-none absolute inset-0 flex flex-col justify-end px-[7vw] pb-[15svh] md:justify-center md:pb-0"
        >
          <p className="hud-text flex items-center gap-4">
            <span data-hero-rule className="block h-px w-10 origin-left scale-x-0 bg-blood" />
            <span data-hero-label className="invisible -translate-x-2 opacity-0">
              A FILM ABOUT
            </span>
          </p>
          <h1
            aria-label={NAME}
            className="mt-[2.2vh] font-display text-[clamp(4.8rem,14vw,16rem)] leading-[1] tracking-[-0.03em] text-bone"
          >
            {NAME.split("").map((ch, i) => (
              <span
                key={i}
                aria-hidden
                className="inline-block overflow-hidden px-[0.02em] pt-[0.06em] -mx-[0.02em]"
              >
                <span
                  data-hero-letter
                  className="inline-block"
                  style={{ transform: "translateY(112%)" }}
                >
                  {ch}
                </span>
              </span>
            ))}
          </h1>
          <p className="mask-line mt-[1.2vh] font-display text-[clamp(1.25rem,2.4vw,2.4rem)] italic leading-tight text-bone">
            <span data-hero-sub className="block" style={{ transform: "translateY(115%)" }}>
              a private screening · 21.12
            </span>
          </p>
        </div>

        <div
          ref={cue}
          aria-hidden
          className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 opacity-0"
        >
          <span className="hud-text">scroll</span>
          <span className="scroll-line block h-11 w-px bg-bone" />
        </div>
      </div>
    </section>
  );
}
