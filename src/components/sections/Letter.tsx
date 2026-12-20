import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { letterPause } from "@/lib/arcade";

const PARAGRAPHS = [
  "Archu,",
  "we sat in the same classroom, and I still managed to take the longest possible route to you. I believed one wrong sentence for years. Then life got heavy for a while, and I wasn't myself.",
  "Then one random night in July I texted you, out of nowhere. And somehow everything got quiet, in the best way.",
  "You're my perfect one. Same vibe, same happiness, same thoughts, no ego, and so many plans that I already can't wait for. I genuinely can't imagine my days without you now.",
  "Happy birthday, Bangaram. This is the first one I get to celebrate with you like this, and I'm not planning on it being the last.",
];
const LAST = PARAGRAPHS.length - 1;
const END = { p: LAST, c: (PARAGRAPHS[LAST] ?? "").length };

/** Reel 10. The letter writes itself; every word keeps its place from the start. */
export function Letter() {
  const section = useRef<HTMLElement>(null);
  const signature = useRef<HTMLParagraphElement>(null);
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState({ p: 0, c: 0 });
  const done = at.p === END.p && at.c === END.c;

  useGSAP(
    () => {
      // 40% of the screen is the letter's by now.
      ScrollTrigger.create({
        trigger: section.current,
        start: "top 60%",
        once: true,
        onEnter: () => setStarted(true),
      });
    },
    { scope: section },
  );

  useEffect(() => {
    if (!started || done) return;
    const text = PARAGRAPHS[at.p] ?? "";
    const atEnd = at.c >= text.length;
    const wait = at.c === 0 && at.p === 0 ? 400 : letterPause(text[at.c - 1] ?? "", atEnd);
    const id = window.setTimeout(
      () => setAt(atEnd ? { p: at.p + 1, c: 0 } : { p: at.p, c: at.c + 1 }),
      wait,
    );
    return () => window.clearTimeout(id);
  }, [started, done, at]);

  useEffect(() => {
    if (!done) return;
    const tween = gsap.to(signature.current, {
      clipPath: "inset(-20% -4% -20% -4%)",
      duration: 1.5,
      delay: 0.7,
      ease: "power2.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [done]);

  return (
    <section ref={section} data-reel="10" className="relative bg-background px-6 py-[22svh]">
      <div className="mx-auto max-w-[620px]">
        <div className="flex items-center justify-between">
          <p className="hud-text flex items-center gap-4">
            <span className="block h-px w-10 bg-blood" />
            REEL 10 — A LETTER
          </p>
          {!done && (
            <button
              type="button"
              onClick={() => setAt(END)}
              className="hud-text -m-3 p-3 transition-colors duration-300 hover:text-bone"
            >
              [ skip ]
            </button>
          )}
        </div>

        <p className="sr-only">{PARAGRAPHS.join(" ")} — Abhiroop</p>
        <div
          aria-hidden
          className="mt-[7svh] space-y-[1.5em] font-display text-[22px] leading-[1.5] text-bone md:text-[26px]"
        >
          {PARAGRAPHS.map((text, i) => {
            const shown = i < at.p ? text.length : i === at.p ? at.c : 0;
            return (
              <p key={i}>
                {text.slice(0, shown)}
                {i === at.p && !done && (
                  <span className="relative inline-block h-[1em] w-0 align-[-0.14em]">
                    <span className="blink absolute left-[2px] top-0 block h-full w-[2px] bg-blood" />
                  </span>
                )}
                <span className="invisible">{text.slice(shown)}</span>
              </p>
            );
          })}
        </div>

        <p
          ref={signature}
          className="mt-[1.6em] font-hand text-[40px] leading-none text-blood"
          style={{ clipPath: "inset(-20% 104% -20% -4%)" }}
        >
          — Abhiroop
        </p>
      </div>
    </section>
  );
}
