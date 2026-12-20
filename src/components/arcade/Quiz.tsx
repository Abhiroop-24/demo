import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { blip, jingle } from "@/lib/blip";
import { ALL_CORRECT_LINE, isCorrect, QUIZ, quizVerdict } from "@/lib/arcade";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** Game 3. Seven questions about the two of them. */
export function Quiz() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [lit, setLit] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const cancel = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => cancel, []);

  const question = QUIZ[at];
  if (!question) return null;
  const everyAnswer = question.correct === "all";
  const right = picked !== null && isCorrect(question, picked);

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (everyAnswer) {
      setScore((s) => s + 1);
      // Whichever she chose first, then the rest, one after another.
      const order = [i, ...[0, 1, 2, 3].filter((n) => n !== i)];
      order.forEach((n, k) =>
        later(() => {
          setLit((l) => [...l, n]);
          blip(660 + k * 110, 80);
        }, k * 190),
      );
    } else if (isCorrect(question, i)) {
      setScore((s) => s + 1);
      setLit([i]);
      blip(880, 90);
    } else {
      blip(150, 160, 0, "sawtooth");
      gsap.to(buttons.current[i] ?? null, {
        keyframes: { x: [0, -8, 7, -5, 4, 0] },
        duration: 0.34,
        ease: "none",
      });
      later(() => setLit([question.correct as number]), 650);
    }
  };

  const next = () => {
    cancel();
    blip(440, 50);
    if (at + 1 >= QUIZ.length) {
      setDone(true);
      jingle([523, 659, 784], 110);
      return;
    }
    setAt(at + 1);
    setPicked(null);
    setLit([]);
  };

  const again = () => {
    cancel();
    setAt(0);
    setPicked(null);
    setLit([]);
    setScore(0);
    setDone(false);
    blip(440, 60);
  };

  if (done) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[4svh] px-6 text-center">
        <p className="hud-text">FINAL SCORE</p>
        <p className="font-display text-[clamp(5rem,17vw,15rem)] leading-[0.9] tracking-[-0.03em] text-bone tabular-nums">
          {score} <span className="italic text-blood">/ {QUIZ.length}</span>
        </p>
        <p className="font-display text-[clamp(1.5rem,3.2vw,3rem)] italic leading-tight text-bone">
          {quizVerdict(score)}
        </p>
        <button type="button" onClick={again} className="btn-mono btn-mono-red mt-2">
          [ AGAIN ]
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-[1100px] flex-col justify-center px-[6vw] py-6">
      <p className="hud-text tabular-nums">
        Q {pad(at + 1)} / {pad(QUIZ.length)}
      </p>
      <h3 className="mt-[3svh] font-display text-[clamp(2.1rem,5.6vw,5.6rem)] leading-[1.02] tracking-[-0.02em] text-bone">
        {question.q}
      </h3>

      <div className="mt-[5svh] grid gap-3 md:grid-cols-2">
        {question.options.map((option, i) => {
          const on = lit.includes(i);
          const wrong = picked === i && !right;
          return (
            <button
              key={option}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              onClick={() => pick(i)}
              aria-disabled={picked !== null}
              className={cn(
                "flex items-baseline gap-4 border px-5 py-4 text-left font-mono text-[12px] leading-snug tracking-[0.04em] transition-colors duration-300 md:text-[14px]",
                on
                  ? "border-blood bg-blood text-bone"
                  : wrong
                    ? "border-blood text-ash"
                    : picked === null
                      ? "border-bone/60 text-bone hover:border-bone hover:bg-bone hover:text-ink"
                      : "border-bone/25 text-ash",
              )}
            >
              <span className="text-[10px] opacity-70">{"ABCD"[i]}</span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      <div
        className="mt-[4svh] flex min-h-[5.5rem] flex-col items-start gap-4 md:flex-row md:items-center md:justify-between"
        aria-live="polite"
      >
        {picked !== null &&
          (everyAnswer ? (
            <p className="font-mono text-[12px] tracking-[0.06em] text-bone md:text-[14px]">
              {ALL_CORRECT_LINE}
            </p>
          ) : right ? (
            <p className="font-mono text-[12px] tracking-[0.06em] text-bone md:text-[14px]">
              correct.
            </p>
          ) : (
            <p className="font-display text-[clamp(1.4rem,2.6vw,2.4rem)] italic leading-tight text-blood">
              {question.roast}
            </p>
          ))}
        {picked !== null && (
          <button type="button" onClick={next} className="btn-mono shrink-0">
            {at + 1 >= QUIZ.length ? "[ RESULT ]" : "[ NEXT ]"}
          </button>
        )}
      </div>
    </div>
  );
}
