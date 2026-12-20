import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { blip, jingle } from "@/lib/blip";
import { dealPairs } from "@/lib/arcade";
import { POLAROIDS, type Polaroid } from "@/lib/polaroids";
import { cn } from "@/lib/utils";

const PAIRS = 8;
const HEART = [" 21 12", "2112112", " 21121", "  121", "   2"].join("\n");
const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const FACE = "absolute inset-0 [backface-visibility:hidden]";

function Print({ photo, className }: { photo: Polaroid; className?: string }) {
  return (
    <span className={cn("block border border-ink/10 bg-polaroid p-[6%] pb-[20%]", className)}>
      <img
        src={photo.src}
        alt={photo.caption}
        draggable={false}
        decoding="async"
        className="aspect-square w-full select-none object-cover object-[50%_35%]"
      />
    </span>
  );
}

/** Game 1. Sixteen cards, eight photos of her, find the pairs. */
export function MemoryGame() {
  const [deck, setDeck] = useState<Polaroid[]>(() => dealPairs(POLAROIDS, PAIRS));
  const [up, setUp] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [won, setWon] = useState(false);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const fan = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  // The win: the eight prints fly into a fan.
  useEffect(() => {
    const root = fan.current;
    if (!won || !root) return;
    const prints = root.querySelectorAll<HTMLElement>("[data-print]");
    const w = prints[0]?.offsetWidth ?? 120;
    const tween = gsap.fromTo(
      prints,
      {
        x: () => (Math.random() - 0.5) * window.innerWidth * 0.9,
        y: () => window.innerHeight * 0.7,
        rotation: () => (Math.random() - 0.5) * 120,
        autoAlpha: 0,
      },
      {
        x: (i) => (i - 3.5) * w * 0.4,
        y: (i) => Math.pow(i - 3.5, 2) * w * 0.035,
        rotation: (i) => (i - 3.5) * 7,
        autoAlpha: 1,
        duration: 1.1,
        stagger: 0.07,
        ease: "expo.out",
      },
    );
    return () => {
      tween.kill();
    };
  }, [won]);

  const flip = (i: number) => {
    const card = deck[i];
    if (
      !card ||
      busy.current ||
      won ||
      up.includes(i) ||
      matched.includes(card.id) ||
      up.length >= 2
    )
      return;
    if (!running) setRunning(true);
    blip(520, 50);
    const next = [...up, i];
    setUp(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const first = deck[next[0] ?? -1];
    const pair = next.map((n) => cards.current[n]);
    busy.current = true;
    if (first && first.id === card.id) {
      later(() => {
        const all = [...matched, card.id];
        setMatched(all);
        setUp([]);
        busy.current = false;
        jingle([660, 990], 80);
        gsap.fromTo(
          pair,
          { scale: 1 },
          { scale: 1.08, duration: 0.2, ease: "power2.out", yoyo: true, repeat: 1 },
        );
        if (all.length === PAIRS) {
          setRunning(false);
          later(() => {
            setWon(true);
            jingle([523, 659, 784, 1047], 110);
          }, 900);
        }
      }, 520);
    } else {
      later(() => {
        blip(160, 140, 0, "sawtooth");
        gsap.to(pair, { keyframes: { x: [0, -6, 5, -4, 3, 0] }, duration: 0.3, ease: "none" });
      }, 500);
      later(() => {
        setUp([]);
        busy.current = false;
      }, 1200);
    }
  };

  const again = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    busy.current = false;
    setDeck(dealPairs(POLAROIDS, PAIRS));
    setUp([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);
    setRunning(false);
    setWon(false);
    blip(440, 60);
  };

  const stats = (
    <p className="hud-text tabular-nums text-bone">
      MOVES {String(moves).padStart(2, "0")} <span className="mx-3 text-ash">/</span> TIME{" "}
      {clock(seconds)}
    </p>
  );

  if (won) {
    const found = matched
      .map((id) => POLAROIDS.find((p) => p.id === id))
      .filter((p): p is Polaroid => !!p);
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[5svh] px-6 text-center">
        <div ref={fan} className="relative h-[min(30svh,240px)] w-full">
          {found.map((p) => (
            <span
              key={p.id}
              data-print
              className="invisible absolute left-1/2 top-0 -ml-[min(11svh,90px)] block w-[min(22svh,180px)] origin-[50%_130%]"
            >
              <Print photo={p} />
            </span>
          ))}
        </div>
        <p className="max-w-[18ch] font-display text-[clamp(1.8rem,4.4vw,4.2rem)] italic leading-[1.05] text-bone">
          you remember everything. that&apos;s the problem, Bujji.
        </p>
        {stats}
        <button type="button" onClick={again} className="btn-mono btn-mono-red">
          [ AGAIN ]
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-4 py-4">
      {stats}
      <div
        className="grid grid-cols-4 gap-2 md:gap-3"
        style={{ width: "min(92vw, calc((100svh - 190px) / 1.22))" }}
      >
        {deck.map((photo, i) => {
          const done = matched.includes(photo.id);
          const face = done || up.includes(i);
          return (
            <button
              key={`${photo.id}-${i}`}
              ref={(el) => {
                cards.current[i] = el;
              }}
              type="button"
              onClick={() => flip(i)}
              aria-label={face ? photo.caption : `card ${i + 1}, face down`}
              className="relative aspect-[1/1.18] [perspective:900px]"
            >
              <span
                className={cn(
                  "absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] [transform-style:preserve-3d]",
                  face && "[transform:rotateY(180deg)]",
                )}
              >
                <span
                  className={cn(
                    FACE,
                    "flex flex-col items-center justify-center gap-2 border border-blood bg-ink",
                  )}
                >
                  <pre
                    aria-hidden
                    className="font-mono text-[6px] leading-[1.05] text-wine md:text-[8px]"
                  >
                    {HEART}
                  </pre>
                  <span className="font-mono text-[9px] tracking-[0.15em] text-ash md:text-[10px]">
                    21·12
                  </span>
                </span>
                <span
                  className={cn(
                    FACE,
                    "[transform:rotateY(180deg)]",
                    done && "outline outline-2 outline-blood",
                  )}
                >
                  <Print photo={photo} className="h-full" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
