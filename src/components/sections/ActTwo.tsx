import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";

function Half({
  side,
  who,
  place,
  hostel,
}: {
  side: "him" | "her";
  who: string;
  place: string;
  hostel: string;
}) {
  const him = side === "him";
  return (
    <div
      data-half={side}
      className={`flex flex-col justify-center pb-[16svh] will-change-transform ${
        him ? "items-end pl-[5vw] pr-[6vw] text-right" : "items-start pl-[6vw] pr-[5vw] text-left"
      }`}
    >
      <p data-in className="hud-text">
        {who}
      </p>
      <h2
        data-in
        className="mt-[2.4svh] font-display text-[clamp(2.3rem,7.2vw,8.5rem)] leading-[0.96] tracking-[-0.02em] text-bone"
      >
        {place}
      </h2>
      <p data-in className="mt-[2.4svh] font-mono text-[11px] tracking-[0.08em] text-ash">
        {hostel}
      </p>
    </div>
  );
}

/** Reel 03. Two hostels, two years, and a line down the middle. */
export function ActTwo() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section.current,
          start: "top 45%",
          end: "bottom bottom",
          scrub: true,
        },
      });
      tl.fromTo(
        "[data-divider]",
        { scaleY: 0 },
        { scaleY: 1, duration: 2.2, ease: "power2.inOut" },
        0,
      )
        .fromTo(
          "[data-in]",
          { autoAlpha: 0, y: 28 },
          { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.16, ease: "power3.out" },
          0.9,
        )
        .fromTo("[data-dot]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 2.1)
        .to('[data-half="him"]', { x: "-4vw", duration: 5 }, 2.8)
        .to('[data-half="her"]', { x: "4vw", duration: 5 }, 2.8)
        .to('[data-dot="him"]', { x: "-41vw", duration: 5 }, 2.8)
        .to('[data-dot="her"]', { x: "41vw", duration: 5 }, 2.8)
        .fromTo(
          '[data-trail="him"]',
          { clipPath: "inset(0% 0% 0% 100%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 5 },
          2.8,
        )
        .fromTo(
          '[data-trail="her"]',
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 5 },
          2.8,
        )
        .fromTo(
          "[data-verdict]",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 1.4 },
          7.2,
        )
        .to({}, { duration: 0.6 }, 8.6);
    },
    { scope: section },
  );

  return (
    <section ref={section} data-reel="3" className="relative h-[250svh] bg-background">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <p className="hud-text absolute left-[7vw] top-[11svh]">ACT II — DISTANCE</p>

        <div className="absolute inset-0 grid grid-cols-2">
          <Half side="him" who="ME" place="Udupi." hostel="PU · hostel" />
          <Half side="her" who="YOU" place="another hostel." hostel="PU · far away" />
        </div>

        <div
          data-divider
          aria-hidden
          className="absolute left-1/2 top-0 h-full w-px origin-top bg-blood"
        />

        <div aria-hidden className="absolute left-0 top-[69%] h-0 w-full">
          <span
            data-trail="him"
            className="trail-blood absolute right-1/2 top-0 h-px w-[41vw] opacity-60"
          />
          <span
            data-trail="her"
            className="trail-bone absolute left-1/2 top-0 h-px w-[41vw] opacity-50"
          />
          <span
            data-dot="him"
            className="absolute left-1/2 top-0 block size-0 will-change-transform"
          >
            <span
              className="glow-blood absolute -left-4 -top-4 size-8"
              style={{ borderRadius: "50%" }}
            />
            <span
              className="absolute -left-[3.5px] -top-[3.5px] size-[7px] bg-blood"
              style={{ borderRadius: "50%" }}
            />
          </span>
          <span
            data-dot="her"
            className="absolute left-1/2 top-0 block size-0 will-change-transform"
          >
            <span
              className="glow-bone absolute -left-4 -top-4 size-8"
              style={{ borderRadius: "50%" }}
            />
            <span
              className="absolute -left-[3.5px] -top-[3.5px] size-[7px] bg-bone"
              style={{ borderRadius: "50%" }}
            />
          </span>
        </div>

        <p
          data-verdict
          className="invisible absolute inset-x-[7vw] bottom-[11svh] text-center font-display text-[clamp(1.35rem,2.7vw,2.7rem)] italic leading-tight text-bone opacity-0"
        >
          {/* Its own strip of background, so the divider does not run through the words. */}
          <span className="inline-block bg-background px-5 py-2">
            two years apart. we drifted. but I never really forgot you.
          </span>
        </p>
      </div>
    </section>
  );
}
