import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { nudgeScroll, replayFilm } from "@/lib/scroll";

const CREDITS: ReadonlyArray<readonly [role: string, name: string]> = [
  ["STARRING", "you"],
  ["ALSO STARRING", "archu, bangaram and bujji (all you)"],
  ["DIRECTED BY", "your abhiroop"],
  ["WRITTEN BY", "that one “hey” in july"],
  ["CAMERA", "my nikon, and you putting up with me"],
  ["WRONG INFO", "your best friend in class 10. still not over it."],
  ["LOCATION", "bangalore"],
  ["SPECIAL THANKS", "snapchat, for those few snaps"],
];

/**
 * End credits. They are ordinary page content, so scrolling moves them; left
 * alone, the page rolls itself slowly until "fin." is on screen.
 */
export function Credits() {
  const section = useRef<HTMLElement>(null);
  const [rolling, setRolling] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let armed = false;
    let cancelled = false;
    let holdUntil = 0;
    let carry = 0;
    const arm = (on: boolean) => {
      armed = on;
      setRolling(on);
    };
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top 55%",
      end: "bottom bottom",
      onEnter: () => arm(true),
      onLeave: () => arm(false),
      onLeaveBack: () => {
        cancelled = false;
        arm(false);
      },
    });

    // Her own scrolling always wins; scrolling back up stops the roll until she returns.
    const hold = (ms: number) => {
      holdUntil = performance.now() + ms;
    };
    const onWheel = (e: WheelEvent) => {
      cancelled = e.deltaY < 0;
      hold(1400);
    };
    const onTouch = () => hold(2600);
    const onKey = () => hold(1400);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("keydown", onKey);

    const tick = (_t: number, dt: number) => {
      if (!armed || cancelled || pausedRef.current || performance.now() < holdUntil) return;
      carry += (window.innerHeight * 0.085 * Math.min(dt, 50)) / 1000;
      if (carry >= 1) {
        const whole = Math.floor(carry);
        carry -= whole;
        nudgeScroll(whole);
      }
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      trigger.kill();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <section ref={section} aria-label="End credits" className="relative bg-background">
      {rolling && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="hud-text fixed bottom-2 left-1/2 z-[71] -translate-x-1/2 whitespace-nowrap p-3 transition-colors duration-300 hover:text-bone"
        >
          {paused ? "[ ROLL CREDITS ]" : "[ PAUSE CREDITS ]"}
        </button>
      )}

      <dl className="mx-auto grid max-w-[1200px] gap-y-[12svh] px-[6vw] pb-[26svh] pt-[38svh]">
        {CREDITS.map(([role, name]) => (
          <div
            key={role}
            className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-baseline gap-x-6 md:grid-cols-2 md:gap-x-12"
          >
            <dt className="hud-text text-right leading-[1.5]">{role}</dt>
            <dd className="font-display text-[clamp(1.45rem,3.4vw,3.6rem)] leading-[1.05] tracking-[-0.01em] text-bone">
              {name}
            </dd>
          </div>
        ))}
      </dl>

      <p className="px-6 pb-[30svh] text-center font-mono text-[11px] leading-relaxed tracking-[0.1em] text-ash md:text-[12px]">
        I made this for you, archu. that's all.
      </p>

      <div className="flex h-svh flex-col items-center justify-center gap-[6svh] px-6">
        <p className="font-display text-[clamp(6rem,24vw,24rem)] italic leading-[0.8] tracking-[-0.03em] text-bone">
          fin.
        </p>
        <button type="button" onClick={replayFilm} className="btn-mono">
          [ ↺ REPLAY FROM THE START ]
        </button>
      </div>
    </section>
  );
}
