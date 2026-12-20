import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";

const LINE_A = ["Same", "classroom."];
const LINE_B = ["never", "said", "a", "word."];
const SNAPS = [56, 50, 44, 38, 32];

const STORY = "font-display italic text-[clamp(1.4rem,2.6vw,2.5rem)] leading-[1.22] text-bone";

function Words({ words }: { words: string[] }) {
  return (
    <>
      {words.map((w) => (
        <span
          key={w}
          className="mr-[0.22em] inline-block overflow-hidden pb-[0.16em] -mb-[0.16em] align-top"
        >
          <span data-word className="inline-block" style={{ transform: "translateY(118%)" }}>
            {w}
          </span>
        </span>
      ))}
    </>
  );
}

/** Reel 02. Class 10: the girl in his class, the wrong answer, and what he never said. */
export function ActOne() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const rise = { autoAlpha: 0, y: 26 };
      const risen = { autoAlpha: 1, y: 0, duration: 0.9, ease: "power2.out" };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section.current,
          start: "top 55%",
          end: "bottom bottom",
          scrub: true,
        },
      });

      tl.to("[data-label]", { autoAlpha: 1, duration: 0.4 }, 0)
        .to("[data-rule]", { scaleX: 1, duration: 0.5, ease: "power2.out" }, 0)
        .to(
          "[data-a] [data-word]",
          { yPercent: 0, y: 0, duration: 0.9, stagger: 0.5, ease: "power3.out" },
          0.3,
        )
        .to(
          "[data-b] [data-word]",
          { yPercent: 0, y: 0, duration: 0.9, stagger: 0.3, ease: "power3.out" },
          1.7,
        )
        .to("[data-numeral]", { autoAlpha: 1, duration: 1.2 }, 0.6)
        .to(
          "[data-headline]",
          { yPercent: -22, autoAlpha: 0, filter: "blur(10px)", duration: 0.8, ease: "power2.in" },
          4.0,
        )
        // The story, one line at a time.
        .fromTo('[data-s="1"]', rise, risen, 4.9)
        .fromTo('[data-s="2"]', rise, risen, 6.1)
        .fromTo('[data-s="3"]', rise, risen, 7.3)
        .fromTo('[data-s="4"]', rise, risen, 8.6)
        // The next beat: the answer gets crossed out by hand.
        .fromTo(
          "[data-cross]",
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" },
          10.0,
        )
        .fromTo(
          "[data-wasnt]",
          { autoAlpha: 0, scale: 0.55 },
          { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2.2)" },
          10.7,
        )
        .to("[data-page-a]", { autoAlpha: 0, y: -30, duration: 0.7, ease: "power2.in" }, 12.1)
        .fromTo('[data-s="6"]', rise, risen, 12.9)
        .fromTo(
          "[data-snap]",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.18, ease: "power2.out" },
          14.0,
        )
        .fromTo("[data-caption]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 15.0)
        .fromTo(
          '[data-s="7"]',
          { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, duration: 1.1, ease: "power2.out" },
          16.0,
        )
        .to({}, { duration: 1.5 }, 17.1);
    },
    { scope: section },
  );

  return (
    <section ref={section} data-reel="2" className="relative h-[430svh] bg-background">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <p className="hud-text absolute left-[7vw] right-[7vw] top-[11svh] flex items-center gap-4 leading-relaxed">
          <span data-rule className="block h-px w-10 shrink-0 origin-left scale-x-0 bg-blood" />
          <span data-label className="invisible opacity-0">
            ACT I · CLASS 10 · OUTREACH SCHOOL
          </span>
        </p>

        <span
          data-numeral
          aria-hidden
          className="pointer-events-none invisible absolute -right-[1vw] bottom-[-9svh] hidden font-display text-[62svh] italic leading-none text-burgundy opacity-0 md:block"
        >
          I
        </span>

        <div data-headline className="absolute inset-0 flex flex-col justify-center px-[7vw]">
          <h2
            aria-label="Same classroom. never said a word."
            className="font-display text-[clamp(3.1rem,11vw,12.5rem)] leading-[0.98] tracking-[-0.025em] text-bone"
          >
            <span data-a aria-hidden className="block">
              <Words words={LINE_A} />
            </span>
            <span data-b aria-hidden className="block italic text-blood">
              <Words words={LINE_B} />
            </span>
          </h2>
        </div>

        <div
          data-page-a
          className={`absolute inset-0 flex flex-col items-center justify-center gap-[4.6svh] px-[8vw] pt-[6svh] text-center ${STORY}`}
        >
          <p data-s="1" className="invisible">
            there was this girl in my class.
          </p>
          <p data-s="2" className="invisible">
            I liked her. a lot.
          </p>
          <p data-s="3" className="invisible max-w-[22em]">
            I was too shy to tell her, so I asked her best friend if she was single.
          </p>
          <p data-s="4" className="invisible pb-[3.2rem] md:pb-0">
            she said,{" "}
            <span className="relative inline-block whitespace-nowrap">
              “she's committed.”
              <svg
                aria-hidden
                viewBox="0 0 200 20"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -inset-x-[4%] top-[34%] h-[46%] w-[108%] overflow-visible"
              >
                <path
                  data-cross
                  d="M2,12 C24,7 43,14 66,10 S108,6 131,11 S172,13 198,7"
                  fill="none"
                  stroke="var(--color-blood)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
              </svg>
              <span
                data-wasnt
                className="invisible absolute left-1/2 top-full mt-1 -ml-[2.1em] block -rotate-[4deg] whitespace-nowrap font-hand text-[36px] not-italic leading-none text-blood md:left-full md:top-[-0.35em] md:ml-5 md:mt-0 md:text-[44px]"
              >
                she wasn't.
              </span>
            </span>
          </p>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-[8vw] pt-[6svh] text-center">
          <p data-s="6" className={`invisible ${STORY}`}>
            so I never said it. a few snaps, that's all.
          </p>
          <div aria-hidden className="mt-[5svh] flex items-end justify-center gap-3">
            {SNAPS.map((size, i) => (
              <span key={size} data-snap className="invisible block">
                <span
                  className="block border border-ash"
                  style={{ width: size, height: size, opacity: 0.75 - i * 0.12 }}
                />
              </span>
            ))}
          </div>
          <p
            data-caption
            className="invisible mt-[2.4svh] font-mono text-[10px] leading-relaxed tracking-[0.08em] text-ash md:text-[11px]"
          >
            all the courage I had back then.
          </p>
          <p
            data-s="7"
            className="invisible mt-[8svh] font-display text-[clamp(2rem,4.6vw,4.6rem)] italic leading-[1.05] text-blood"
          >
            I should've just asked you.
          </p>
        </div>
      </div>
    </section>
  );
}
