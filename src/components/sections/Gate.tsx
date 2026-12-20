import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { startAudio } from "@/lib/audio";
import { useTypewriter } from "@/hooks/use-typewriter";
import { GATE_HEADLINE, TERMINAL_LINES, noState, yesAttempt } from "@/lib/gateScript";

type Rect = { l: number; t: number; r: number; b: number };

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function padded(el: Element | null, pad: number): Rect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad };
}

const overlaps = (a: Rect, b: Rect) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

const BUTTON =
  "inline-block whitespace-nowrap border px-9 py-4 font-mono text-xs uppercase tracking-[0.22em] will-change-transform";

/**
 * Section 0. Covers the film until she answers. `onReveal` fires as the gate
 * starts wiping away, `onDone` once it is fully gone.
 */
export function Gate({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const glitch = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const terminal = useRef<HTMLDivElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const teaseEl = useRef<HTMLParagraphElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const yes = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const redShift = useRef<SVGFEOffsetElement>(null);
  const blueShift = useRef<SVGFEOffsetElement>(null);

  const [typed, setTyped] = useState<string[]>([]);
  const [activeLine, setActiveLine] = useState(0);
  const [asked, setAsked] = useState(false);
  const [tease, setTease] = useState("");
  const [noCount, setNoCount] = useState(0);

  const ready = useRef(false);
  const leaving = useRef(false);
  const attempts = useRef(0);
  const settled = useRef(false);
  const noCountRef = useRef(0);
  const lastDodge = useRef(0);
  const pulse = useRef<gsap.core.Tween | null>(null);

  const teaseTyped = useTypewriter(tease, 28);
  const noView = noState(noCount);

  // Terminal lines, one character at a time.
  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    setTyped([]);
    setActiveLine(0);
    void (async () => {
      await wait(600);
      for (let i = 0; i < TERMINAL_LINES.length; i++) {
        const line = TERMINAL_LINES[i] ?? "";
        if (cancelled) return;
        setActiveLine(i);
        for (let c = 1; c <= line.length; c++) {
          if (cancelled) return;
          setTyped((prev) => {
            const next = prev.slice();
            next[i] = line.slice(0, c);
            return next;
          });
          await wait(35);
        }
        await wait(340);
      }
      if (!cancelled) setAsked(true);
    })();

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // The question rises out of its masks, then the buttons arrive.
  useEffect(() => {
    if (!asked) return;
    const lines = headline.current?.querySelectorAll("[data-line]");
    if (!lines || !buttons.current) return;
    const tl = gsap.timeline();
    tl.fromTo(
      lines,
      { yPercent: 115, y: 0 },
      { yPercent: 0, duration: 1.4, stagger: 0.14, ease: "expo.out" },
    ).fromTo(
      buttons.current,
      { autoAlpha: 0, y: 24 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 1,
        ease: "expo.out",
        onStart: () => {
          ready.current = true;
        },
      },
      "-=0.75",
    );
    return () => {
      tl.kill();
    };
  }, [asked]);

  const applyYesScale = useCallback(() => {
    const el = yes.current;
    if (!el) return;
    pulse.current?.kill();
    pulse.current = null;
    const target = noState(noCountRef.current).yesScale * (settled.current ? 1.15 : 1);
    gsap.to(el, {
      scale: target,
      duration: 0.6,
      ease: "expo.out",
      overwrite: "auto",
      onComplete: () => {
        if (!settled.current || leaving.current) return;
        pulse.current = gsap.to(el, {
          scale: target * 1.05,
          duration: 0.95,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      },
    });
  }, []);

  const dodge = useCallback((px: number, py: number) => {
    const el = yes.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const box = el.getBoundingClientRect();
    const curX = Number(gsap.getProperty(el, "x")) || 0;
    const curY = Number(gsap.getProperty(el, "y")) || 0;
    const homeX = box.left + box.width / 2 - curX;
    const homeY = box.top + box.height / 2 - curY;
    const scale = noState(noCountRef.current).yesScale;
    const w = el.offsetWidth * scale;
    const h = el.offsetHeight * scale;
    // 80px from every edge, less only when the screen is too small for that.
    const mx = Math.max(12, Math.min(80, (vw - w) / 2 - 8));
    const my = Math.max(12, Math.min(80, (vh - h) / 2 - 8));

    const blocked = [
      padded(headline.current, 18),
      padded(terminal.current, 12),
      padded(teaseEl.current, 12),
      padded(no.current, 18),
    ].filter((r): r is Rect => r !== null);

    let cx = homeX;
    let cy = homeY;
    for (let i = 0; i < 120; i++) {
      cx = rand(mx + w / 2, vw - mx - w / 2);
      cy = rand(my + h / 2, vh - my - h / 2);
      const me: Rect = { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2 };
      // The headline is never negotiable; the other rules relax if space is tight.
      const hits = blocked.some((r, idx) => (idx === 0 || i < 80) && overlaps(me, r));
      const farFromPointer = Math.hypot(cx - px, cy - py) > (i < 80 ? 190 : 110);
      if (!hits && farFromPointer) break;
    }

    gsap.to(el, {
      x: cx - homeX,
      y: cy - homeY,
      rotation: rand(-8, 8),
      duration: 0.5,
      ease: "elastic.out(1,0.5)",
      overwrite: "auto",
    });
  }, []);

  const proceed = useCallback(() => {
    if (leaving.current) return;
    const rootEl = root.current;
    const stageEl = stage.current;
    const layer = glitch.current;
    const flashEl = flash.current;
    if (!rootEl || !stageEl || !layer || !flashEl) return;
    leaving.current = true;
    pulse.current?.kill();
    startAudio();

    // 6-10 horizontal slices, each a copy of the stage clipped to its band.
    const count = 6 + Math.floor(Math.random() * 5);
    const weights = Array.from({ length: count }, () => rand(0.5, 1.6));
    const total = weights.reduce((a, b) => a + b, 0);
    const slices: HTMLDivElement[] = [];
    let top = 0;
    for (const wgt of weights) {
      const height = (wgt / total) * 100;
      const slice = document.createElement("div");
      slice.style.cssText = `position:absolute;inset:0;clip-path:inset(${top}% -20% ${Math.max(0, 100 - top - height)}% -20%);will-change:transform;`;
      slice.appendChild(stageEl.cloneNode(true));
      layer.appendChild(slice);
      slices.push(slice);
      top += height;
    }
    layer.style.filter = "url(#gate-rgb-split)";
    stageEl.style.visibility = "hidden";

    const flashes = [0.4, 0.05, 0.3, 0, 0.4, 0.12, 0, 0.4, 0.2, 0];
    const tl = gsap.timeline();
    flashes.forEach((opacity, i) => {
      tl.call(
        () => {
          for (const slice of slices) {
            const dx = Math.random() < 0.3 ? 0 : rand(-90, 90);
            slice.style.transform = `translate3d(${dx}px,0,0)`;
          }
          const shift = rand(5, 22);
          redShift.current?.setAttribute("dx", String(shift));
          blueShift.current?.setAttribute("dx", String(-shift));
          flashEl.style.opacity = String(opacity);
        },
        undefined,
        i * 0.07,
      );
    });
    tl.call(
      () => {
        layer.replaceChildren();
        layer.style.filter = "none";
        flashEl.style.opacity = "0";
        stageEl.style.visibility = "visible";
        onReveal();
      },
      undefined,
      0.7,
    );
    tl.fromTo(
      rootEl,
      { clipPath: "inset(0% 0% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 100% 0%)",
        duration: 1.25,
        ease: "expo.inOut",
        onComplete: onDone,
      },
      0.7,
    );
  }, [onDone, onReveal]);

  // One "approach" on YES: a mouse getting near it, or a tap.
  const approachYes = useCallback(
    (px: number, py: number) => {
      const now = performance.now();
      if (now - lastDodge.current < 260) return;
      lastDodge.current = now;
      attempts.current += 1;
      const step = yesAttempt(attempts.current);
      setTease(step.line);
      if (step.dodge) {
        dodge(px, py);
        return;
      }
      settled.current = true;
      if (yes.current) {
        gsap.to(yes.current, { rotation: 0, duration: 0.6, ease: "expo.out", overwrite: "auto" });
      }
      applyYesScale();
    },
    [applyYesScale, dodge],
  );

  const onYesEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ready.current || leaving.current || settled.current) return;
    approachYes(e.clientX, e.clientY);
  };

  const onYesClick = (e: React.MouseEvent) => {
    if (!ready.current || leaving.current) return;
    if (settled.current) {
      proceed();
      return;
    }
    approachYes(e.clientX, e.clientY);
  };

  const pokeNo = () => {
    if (!ready.current || leaving.current || noState(noCountRef.current).actsAsYes) return;
    noCountRef.current += 1;
    setNoCount(noCountRef.current);
    const next = noState(noCountRef.current);
    if (no.current) {
      gsap.to(no.current, {
        scale: next.noScale,
        duration: 0.5,
        ease: "expo.out",
        overwrite: "auto",
      });
    }
    applyYesScale();
  };

  const onNoEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") pokeNo();
  };

  const onNoClick = () => {
    if (!ready.current || leaving.current) return;
    if (noState(noCountRef.current).actsAsYes) proceed();
    else pokeNo();
  };

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[60] overflow-hidden bg-background"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <div
        ref={stage}
        className="absolute inset-0 flex flex-col justify-center bg-background px-[7vw] pb-[6vh] pt-[10vh]"
      >
        <div
          ref={terminal}
          className="mb-[5vh] min-h-[4.5rem] font-mono text-[12px] leading-6 text-ash md:text-[13px]"
        >
          {TERMINAL_LINES.map((line, i) => {
            const text = typed[i];
            if (text === undefined) return null;
            return (
              <p key={line} aria-label={line}>
                <span aria-hidden>{text}</span>
                {i === activeLine && (
                  <span
                    aria-hidden
                    className="blink ml-1 inline-block h-[1.05em] w-[0.6em] translate-y-[0.18em] bg-bone"
                  />
                )}
              </p>
            );
          })}
        </div>

        <h2
          ref={headline}
          aria-label={GATE_HEADLINE.join(" ")}
          className="font-display text-[clamp(3.4rem,11.5vw,13rem)] italic leading-[0.92] tracking-[-0.02em] text-bone"
        >
          {GATE_HEADLINE.map((line) => (
            <span key={line} aria-hidden className="mask-line">
              <span data-line className="block" style={{ transform: "translateY(115%)" }}>
                {line}
              </span>
            </span>
          ))}
        </h2>

        <p
          ref={teaseEl}
          aria-live="polite"
          className="mt-[4vh] h-5 font-mono text-[12px] leading-5 text-blood md:text-[13px]"
        >
          {teaseTyped && (
            <>
              <span className="text-ash">{"> "}</span>
              {teaseTyped}
            </>
          )}
        </p>

        <div
          ref={buttons}
          className="invisible mt-[4vh] flex flex-wrap items-center gap-6 opacity-0"
        >
          <button
            ref={yes}
            type="button"
            onPointerEnter={onYesEnter}
            onClick={onYesClick}
            className={`${BUTTON} relative z-10 border-blood bg-blood text-bone`}
          >
            YES
          </button>
          <button
            ref={no}
            type="button"
            onPointerEnter={onNoEnter}
            onClick={onNoClick}
            className={`${BUTTON} transition-colors duration-500 ${
              noView.actsAsYes
                ? "border-blood bg-blood text-bone"
                : "border-bone bg-transparent text-bone"
            }`}
          >
            {noView.label}
          </button>
        </div>
      </div>

      <div ref={glitch} aria-hidden className="pointer-events-none absolute inset-0" />
      <div
        ref={flash}
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-blood opacity-0"
      />

      <svg aria-hidden className="pointer-events-none absolute size-0">
        <defs>
          <filter
            id="gate-rgb-split"
            x="-10%"
            y="0%"
            width="120%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="r"
            />
            <feOffset ref={redShift} in="r" dx="10" dy="0" result="rs" />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="g"
            />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="b"
            />
            <feOffset ref={blueShift} in="b" dx="-10" dy="0" result="bs" />
            <feBlend in="rs" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="bs" mode="screen" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}
