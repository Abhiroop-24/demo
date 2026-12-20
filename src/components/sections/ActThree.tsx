import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { applyAtmosphere, atmosphere } from "@/lib/atmosphere";

const LINES = ["then came a hard chapter.", "I wasn't myself for a while."] as const;
const FRAME = 1 / 60;

/** Reel 04. The colour drains, the film says almost nothing, and cuts. */
export function ActThree() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const outs = gsap.utils.toArray<HTMLElement>("[data-typed]", root);
      const carets = gsap.utils.toArray<HTMLElement>("[data-caret]", root);

      // The whole page loses its colour as this reel arrives; scrolling back returns it.
      gsap.to(atmosphere, {
        grayIn: 1,
        staticIn: 1,
        ease: "none",
        onUpdate: applyAtmosphere,
        scrollTrigger: { trigger: root, start: "top bottom", end: "top 20%", scrub: true },
      });
      gsap.to(atmosphere, {
        staticOut: 1,
        ease: "none",
        onUpdate: applyAtmosphere,
        scrollTrigger: { trigger: root, start: "bottom bottom", end: "bottom 20%", scrub: true },
      });

      const tl = gsap.timeline({ paused: true });
      LINES.forEach((line, i) => {
        const count = { n: 0 };
        tl.call(
          () => carets.forEach((c, j) => (c.style.display = j === i ? "inline-block" : "none")),
          undefined,
          i === 0 ? 0 : "+=0.8",
        ).to(count, {
          n: line.length,
          duration: line.length * 0.105,
          ease: "none",
          onUpdate: () => {
            const out = outs[i];
            if (out) out.textContent = line.slice(0, Math.round(count.n));
          },
        });
      });
      tl.to("[data-skip]", { autoAlpha: 1, duration: 1.1, ease: "power2.out" }, "+=0.7")
        // The splice: two frames of blank leader, and the picture jumps.
        .set("[data-flash]", { opacity: 1 }, "+=1.1")
        .set("[data-body]", { y: -22 }, "<")
        .set("[data-splice]", { opacity: 1 }, "<")
        .set("[data-flash]", { opacity: 0 }, `>+${2 * FRAME}`)
        .set("[data-body]", { y: 12 }, "<")
        .set("[data-lines]", { opacity: 0.6 }, "<")
        .set("[data-removed]", { autoAlpha: 1 }, "<")
        .set("[data-body]", { y: 0 }, `>+${3 * FRAME}`)
        .set("[data-splice]", { opacity: 0 }, "<");

      ScrollTrigger.create({
        trigger: root,
        start: "top 30%",
        once: true,
        onEnter: () => tl.play(),
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} data-reel="4" className="relative h-[170svh] bg-background">
      <div className="sticky top-0 flex h-svh w-full items-center justify-center overflow-hidden px-[7vw]">
        <div data-body className="flex flex-col items-center text-center">
          <div data-lines>
            {LINES.map((line, i) => (
              <p
                key={line}
                aria-label={line}
                className={`h-6 font-mono text-[13px] leading-6 tracking-[0.08em] text-ash md:text-[15px] ${i ? "mt-3" : ""}`}
              >
                <span data-typed aria-hidden />
                <span
                  data-caret
                  aria-hidden
                  className="blink ml-1 h-[1.05em] w-[0.6em] translate-y-[0.18em] bg-ash"
                  style={{ display: i === 0 ? "inline-block" : "none" }}
                />
              </p>
            ))}
            <p
              data-skip
              className="invisible mt-5 font-mono text-[11px] tracking-[0.08em] text-ash opacity-0"
            >
              this film skips that part.
            </p>
          </div>
          <p
            data-removed
            className="hud-text invisible mt-12 border border-ash px-4 py-3 opacity-0"
          >
            [ SCENE REMOVED ]
          </p>
        </div>
        <div
          data-splice
          aria-hidden
          className="pointer-events-none absolute left-0 top-[46%] h-[3px] w-full bg-bone opacity-0"
        />
        <div
          data-flash
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-bone opacity-0"
        />
      </div>
    </section>
  );
}
