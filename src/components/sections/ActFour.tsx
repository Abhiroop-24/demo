import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";
import { applyAtmosphere, atmosphere } from "@/lib/atmosphere";

/** How far into the pinned scroll the message arrives, and how far back takes it away. */
const LAND_AT = 0.2;
const LAND_BACK = 0.12;

/** Reel 05. A random night in July, one "hey", and the colour comes back. */
export function ActFour() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;

      gsap.set("[data-note]", { y: -260, autoAlpha: 0 });
      gsap.set("[data-wave]", { scale: 0, opacity: 0 });

      // Plays in real time once she reaches it; reverses if she scrolls back up.
      const land = gsap.timeline({ paused: true });
      land
        .set("[data-note]", { autoAlpha: 1 }, 0)
        .to("[data-note]", { y: 0, duration: 0.75, ease: "back.out(1.5)" }, 0)
        .to(
          "[data-note]",
          { keyframes: { x: [0, -7, 6, -5, 4, -2, 0] }, duration: 0.38, ease: "none" },
          0.55,
        )
        .to(
          atmosphere,
          { colourBack: 1, duration: 1.4, ease: "power2.out", onUpdate: applyAtmosphere },
          0.6,
        )
        .fromTo(
          "[data-wave]",
          { scale: 0, opacity: 0.95 },
          { scale: 5, opacity: 0, duration: 1.9, ease: "power2.out" },
          0.6,
        );

      gsap.fromTo(
        "[data-night]",
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top 55%", end: "top top", scrub: true },
        },
      );

      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            onUpdate: (self) => {
              if (self.progress >= LAND_AT) land.timeScale(1).play();
              else if (self.progress < LAND_BACK) land.timeScale(2.2).reverse();
            },
          },
        })
        .to("[data-night-wrap]", { autoAlpha: 0, y: -24, duration: 0.8 }, 3.9)
        .fromTo(
          "[data-line]",
          { yPercent: 118 },
          { yPercent: 0, duration: 1.6, stagger: 1.5, ease: "power3.out" },
          4.4,
        )
        .fromTo(
          "[data-since]",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 1.1, ease: "power2.out" },
          8.1,
        )
        .to({}, { duration: 1.6 }, 9.2);
    },
    { scope: section },
  );

  return (
    <section ref={section} data-reel="5" className="relative h-[280svh] bg-background">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <div
          data-wave
          aria-hidden
          className="colour-wave pointer-events-none absolute left-1/2 top-[13svh] -ml-[30vmax] -mt-[30vmax] size-[60vmax] will-change-transform"
          style={{ borderRadius: "50%" }}
        />

        <div data-night-wrap className="absolute inset-0 flex items-center justify-center px-[7vw]">
          <p
            data-night
            className="invisible font-mono text-[11px] tracking-[0.12em] text-ash opacity-0 md:text-[12px]"
          >
            july 2026. a random night.
          </p>
        </div>

        <div className="absolute inset-x-0 top-[9svh] flex justify-center px-5">
          <div
            data-note
            role="status"
            className="invisible w-[min(340px,100%)] border border-ink bg-bone px-4 py-3 font-mono text-ink will-change-transform"
          >
            <p className="flex items-center gap-2 text-[10px] uppercase leading-none tracking-[0.15em]">
              <span className="block size-[6px] bg-blood" />
              ABHIROOP · now
            </p>
            <p className="mt-2.5 text-[15px] leading-none">hey</p>
          </div>
        </div>

        <h2
          aria-label="out of nowhere, I texted you. and you replied. since then, it's been you. every single day."
          className="absolute inset-0 flex flex-col justify-center px-[7vw] font-display text-[clamp(2.5rem,6.7vw,8.2rem)] leading-[1.02] tracking-[-0.025em] text-foreground"
        >
          <span aria-hidden className="mask-line">
            <span data-line className="block">
              out of nowhere, I texted you.
            </span>
          </span>
          <span aria-hidden className="mask-line italic text-blood">
            <span data-line className="block">
              and you replied.
            </span>
          </span>
          <span
            data-since
            aria-hidden
            className="invisible mt-[4.5svh] block text-[clamp(1.3rem,2.4vw,2.3rem)] italic leading-tight tracking-normal text-bone"
          >
            since then, it's been you. every single day.
          </span>
        </h2>
      </div>
    </section>
  );
}
