import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";

const TRAITS = ["same vibe.", "same happiness.", "same thoughts.", "no ego.", "full plans."];

/** Reel 07. Where they both are now, and why it works. */
export function ActFive() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top 60%", end: "bottom bottom", scrub: true },
      });
      tl.fromTo("[data-label]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0)
        .fromTo(
          "[data-her]",
          { xPercent: -55, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration: 1.7, ease: "power3.out" },
          0.1,
        )
        .fromTo(
          "[data-him]",
          { xPercent: 55, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration: 1.7, ease: "power3.out" },
          0.1,
        );

      root.querySelectorAll<HTMLElement>("[data-trait]").forEach((el, i) => {
        const at = 2.3 + i * 1.35;
        const strike = el.querySelector("[data-strike]");
        // The line arrives, gets crossed out, then the strike takes itself back.
        tl.fromTo(
          el.querySelector("[data-word]"),
          { yPercent: 120 },
          { yPercent: 0, duration: 0.7, ease: "power3.out" },
          at,
        )
          .fromTo(
            strike,
            { scaleX: 0, transformOrigin: "0% 50%" },
            { scaleX: 1, duration: 0.38, ease: "power2.inOut" },
            at + 0.45,
          )
          .set(strike, { transformOrigin: "100% 50%" }, at + 0.85)
          .to(strike, { scaleX: 0, duration: 0.38, ease: "power2.inOut" }, at + 0.86);
      });

      tl.fromTo(
        "[data-check]",
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.6 },
        2.3 + TRAITS.length * 1.35 + 0.2,
      ).to({}, { duration: 1.4 });
    },
    { scope: section },
  );

  return (
    <section ref={section} data-reel="7" className="relative h-[300svh] bg-background">
      <div className="sticky top-0 flex h-svh w-full flex-col justify-center gap-[4.5svh] overflow-hidden px-[7vw]">
        <p data-label className="hud-text invisible flex items-center gap-4">
          <span className="block h-px w-10 bg-blood" />
          ACT V — NOW
        </p>

        <div className="grid gap-x-[6vw] gap-y-[3svh] md:grid-cols-2">
          <div data-her className="invisible">
            <p className="hud-text">HER</p>
            <h2 className="mt-3 font-display text-[clamp(2.7rem,7vw,8.2rem)] leading-[0.95] tracking-[-0.025em] text-bone">
              Dr. Archana
              <span className="ml-3 inline-block align-middle font-mono text-[10px] tracking-[0.12em] text-ash md:text-[12px]">
                (loading...)
              </span>
            </h2>
            <p className="mt-3 font-mono text-[11px] tracking-[0.12em] text-ash md:text-[12px]">
              BDS · 2nd year · KIMS
            </p>
          </div>
          <div data-him className="invisible md:text-right">
            <p className="hud-text">HIM</p>
            <h2 className="mt-3 font-display text-[clamp(2.7rem,7vw,8.2rem)] leading-[0.95] tracking-[-0.025em] text-bone">
              Abhiroop
            </h2>
            <p className="mt-3 font-mono text-[11px] tracking-[0.12em] text-ash md:text-[12px]">
              B.Tech CSE · 3rd year · PES University
            </p>
          </div>
        </div>

        <ul className="flex flex-col items-center font-display text-[clamp(1.55rem,3.3vw,3.3rem)] italic leading-[1.14] text-bone">
          {TRAITS.map((t) => (
            <li key={t} data-trait className="relative">
              <span className="mask-line">
                <span data-word className="block">
                  {t}
                </span>
              </span>
              <span
                data-strike
                aria-hidden
                className="absolute -inset-x-[5%] top-[58%] block h-px bg-blood"
              />
            </li>
          ))}
        </ul>

        <p
          data-check
          className="invisible text-center font-display text-[clamp(1.25rem,2.2vw,2.1rem)] italic leading-tight text-bone"
        >
          same page. every page.
        </p>
      </div>
    </section>
  );
}
