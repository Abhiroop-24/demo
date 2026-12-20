import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { PALETTE } from "@/lib/palette";
import { burstDigits } from "@/lib/confetti";
import { blip, jingle } from "@/lib/blip";
import { BLOW_FIRST_MS, BLOW_NEXT_MS, BLOW_THRESHOLD } from "@/lib/arcade";

const CANDLES = [222, 260, 298];
const WICK_Y = 105;
const WISH = "Happy Birthday, Archu.";
const SMOKE = "M0,0 c-7,-10 7,-17 0,-28 c-7,-11 8,-18 2,-32";

/** Icing along the top of a tier: a band from x0 to x1 with rounded drips hanging off it. */
function icing(
  x0: number,
  x1: number,
  top: number,
  base: number,
  drops: ReadonlyArray<readonly [gap: number, width: number, length: number]>,
) {
  let d = `M${x0},${top} V${base}`;
  for (const [gap, width, length] of drops)
    d += ` h${gap} v${length} a${width / 2},${width / 2} 0 0 0 ${width},0 v${-length}`;
  return `${d} H${x1} V${top} Z`;
}
const ICING_TOP = icing(160, 360, 172, 186, [
  [12, 12, 16],
  [18, 10, 30],
  [14, 14, 10],
  [20, 10, 24],
  [16, 12, 40],
  [12, 10, 14],
  [18, 12, 22],
]);
const ICING_BASE = icing(110, 410, 262, 272, [
  [16, 10, 10],
  [24, 12, 22],
  [20, 10, 8],
  [26, 14, 30],
  [22, 10, 14],
  [18, 12, 20],
  [26, 10, 9],
  [20, 12, 26],
  [16, 10, 12],
]);

type Mic = {
  stream: MediaStream;
  context: AudioContext;
  analyser: AnalyserNode;
  buffer: Float32Array<ArrayBuffer>;
};
type MicState = "idle" | "asking" | "on" | "denied";

/** Reel 11. Three flames, one wish, and her name in lights. */
export function Candles() {
  const stage = useRef<HTMLElement>(null);
  const cake = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const level = useRef<HTMLSpanElement>(null);
  const flames = useRef<(SVGGElement | null)[]>([]);
  const glows = useRef<(SVGCircleElement | null)[]>([]);
  const smokes = useRef<(SVGPathElement | null)[]>([]);
  const mic = useRef<Mic | null>(null);
  const blow = useRef<(index?: number) => void>(() => {});
  const hint = useRef<() => void>(() => {});
  const finished = useRef(false);
  const [micState, setMicState] = useState<MicState>("idle");
  const [out, setOut] = useState(0);

  const stopMic = () => {
    const m = mic.current;
    mic.current = null;
    if (!m) return;
    m.stream.getTracks().forEach((t) => t.stop());
    void m.context.close().catch(() => undefined);
  };

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const state = CANDLES.map((_, i) => ({ life: 1, lean: 0, out: false, phase: i * 2.1 }));
    let visible = false;
    let above = 0;
    let quiet = 0;
    let taken = 0;
    const boost = { v: 0 };
    let clock = 0;
    const tweens: gsap.core.Animation[] = [];

    const finale = () => {
      finished.current = true;
      stopMic();
      const cakeBox = cake.current?.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      const tl = gsap.timeline({ delay: 0.5 });
      tl.to(dim.current, { autoAlpha: 0.8, duration: 0.9, ease: "power2.inOut" }, 0)
        .to(controls.current, { autoAlpha: 0, duration: 0.5 }, 0)
        .to(cake.current, { autoAlpha: 0.3, duration: 0.9 }, 0)
        .add(() => {
          burstDigits(root, {
            x: cakeBox ? cakeBox.left - box.left + cakeBox.width / 2 : box.width / 2,
            y: cakeBox ? cakeBox.top - box.top + cakeBox.height * 0.35 : box.height / 2,
            count: 240,
            colours: [PALETTE.blood, PALETTE.bone],
            hearts: true,
            power: 1250,
            size: 20,
          });
          jingle([392, 392, 440, 392, 523, 494], 240);
        }, 1)
        .to(dim.current, { autoAlpha: 0.5, duration: 1.4, ease: "power2.out" }, 1.1)
        .set("[data-wish]", { autoAlpha: 1 }, 1.2)
        .fromTo(
          "[data-wish-letter]",
          { yPercent: 115 },
          { yPercent: 0, duration: 1.3, stagger: 0.045, ease: "expo.out" },
          1.2,
        )
        .fromTo(
          "[data-wish-date]",
          { yPercent: 120 },
          { yPercent: 0, duration: 1.2, ease: "expo.out" },
          2.3,
        );
      tweens.push(tl);
    };

    blow.current = (index) => {
      const i = index ?? state.findIndex((s) => !s.out);
      const s = state[i];
      if (!s || s.out) return;
      s.out = true;
      blip(240, 130, 0, "sine");
      tweens.push(gsap.to(s, { life: 0, lean: 1, duration: 0.42, ease: "power2.in" }));
      const smoke = smokes.current[i] ?? null;
      tweens.push(
        gsap
          .timeline({ delay: 0.3 })
          .fromTo(
            smoke,
            { strokeDashoffset: 1, opacity: 0.85, y: 0 },
            { strokeDashoffset: 0, duration: 0.9, ease: "power1.out" },
          )
          .to(smoke, { opacity: 0, y: -22, duration: 1.3, ease: "power1.out" }, 0.6),
      );
      const count = state.filter((c) => c.out).length;
      setOut(count);
      if (count === state.length) finale();
    };
    hint.current = () => {
      tweens.push(gsap.fromTo(boost, { v: 1 }, { v: 0, duration: 1.1, ease: "power2.out" }));
    };

    const tick = (_t: number, dtMs: number) => {
      if (!visible) return;
      const dt = Math.min(dtMs, 50);
      clock += dt / 1000;

      // Listen for a blow: loud for long enough, one candle at a time.
      let rms = 0;
      const m = mic.current;
      if (m && !finished.current) {
        m.analyser.getFloatTimeDomainData(m.buffer);
        let sum = 0;
        for (let i = 0; i < m.buffer.length; i++) sum += (m.buffer[i] ?? 0) ** 2;
        rms = Math.sqrt(sum / m.buffer.length);
        if (rms > BLOW_THRESHOLD) {
          quiet = 0;
          above += dt;
          if (above >= (taken === 0 ? BLOW_FIRST_MS : BLOW_NEXT_MS)) {
            above = 0;
            taken++;
            blow.current();
          }
        } else {
          quiet += dt;
          if (quiet > 120) {
            above = 0;
            taken = 0;
          }
        }
        if (level.current)
          level.current.style.transform = `scaleX(${Math.min(1, rms / 0.15).toFixed(3)})`;
      }
      const wind = Math.min(1, rms / BLOW_THRESHOLD);

      state.forEach((s, i) => {
        const flame = flames.current[i];
        const glow = glows.current[i];
        if (!flame || !glow) return;
        if (s.life <= 0.001) {
          flame.setAttribute("visibility", "hidden");
          glow.setAttribute("opacity", "0");
          return;
        }
        const a = Math.sin(clock * 11 + s.phase);
        const b = Math.sin(clock * 23.7 + s.phase * 2.3);
        const c = Math.sin(clock * 6.3 + s.phase * 1.7);
        const sy = (1 + 0.09 * a + 0.05 * b) * s.life;
        const sx = (1 - 0.05 * a) * (0.35 + 0.65 * s.life);
        const skew = 5 * c + 3 * b + wind * 16 + s.lean * 38;
        flame.setAttribute(
          "transform",
          `skewX(${skew.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`,
        );
        glow.setAttribute("opacity", ((0.7 + 0.18 * a + 0.5 * boost.v) * s.life).toFixed(3));
        glow.setAttribute("r", (38 + 4 * b + 14 * boost.v).toFixed(1));
      });
    };
    gsap.ticker.add(tick);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
    });
    io.observe(root);

    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      tweens.forEach((t) => t.kill());
      stopMic();
    };
  }, []);

  const useMic = async () => {
    if (micState === "asking" || micState === "on") return;
    blip(660, 60);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicState("denied");
      return;
    }
    setMicState("asking");
    try {
      // The phone-call filters would swallow the sound of a blow.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (finished.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      mic.current = { stream, context, analyser, buffer: new Float32Array(analyser.fftSize) };
      setMicState("on");
    } catch {
      setMicState("denied");
    }
  };

  return (
    <section
      ref={stage}
      data-reel="11"
      className="relative flex h-svh flex-col items-center justify-center overflow-hidden bg-background px-6"
    >
      <p className="hud-text absolute left-[7vw] top-[11svh] flex items-center gap-4">
        <span className="block h-px w-10 bg-blood" />
        REEL 11 — BLOW THE CANDLES
      </p>

      <div ref={cake} className="w-[min(84vw,54svh,480px)]">
        <svg
          viewBox="60 40 400 350"
          className="block w-full overflow-visible"
          role="group"
          aria-label={`Birthday cake, ${3 - out} of 3 candles lit`}
        >
          <defs>
            <radialGradient id="flame-glow">
              <stop offset="0" stopColor="var(--color-blood)" stopOpacity="0.6" />
              <stop offset="0.45" stopColor="var(--color-blood)" stopOpacity="0.18" />
              <stop offset="1" stopColor="var(--color-blood)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="110" y="262" width="300" height="110" fill="var(--color-burgundy)" />
          <rect x="160" y="172" width="200" height="90" fill="var(--color-wine)" />
          <path
            d="M110,318.5 H410 M110,326.5 H410"
            stroke="var(--color-blood)"
            strokeOpacity="0.45"
          />
          <path d="M160,226.5 H360" stroke="var(--color-burgundy)" />
          <path d={ICING_BASE} fill="var(--color-bone)" />
          <path d={ICING_TOP} fill="var(--color-bone)" />
          <path d="M78,372.5 H442" stroke="var(--color-bone)" />
          <path d="M120,380.5 H400" stroke="var(--color-bone)" strokeOpacity="0.3" />

          {CANDLES.map((x, i) => (
            <g key={x}>
              <rect x={x - 3.5} y="112" width="7" height="60" fill="var(--color-bone)" />
              <path d={`M${x - 3.5},130.5 h7 M${x - 3.5},150.5 h7`} stroke="var(--color-blood)" />
              <path d={`M${x},112 V${WICK_Y}`} stroke="var(--color-ash)" />
              <g transform={`translate(${x} ${WICK_Y})`}>
                <circle
                  ref={(el) => {
                    glows.current[i] = el;
                  }}
                  cy="-16"
                  r="38"
                  fill="url(#flame-glow)"
                  pointerEvents="none"
                  style={{ mixBlendMode: "screen" }}
                />
                <path
                  ref={(el) => {
                    smokes.current[i] = el;
                  }}
                  d={SMOKE}
                  pathLength={1}
                  fill="none"
                  stroke="var(--color-ash)"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                  opacity="0"
                  pointerEvents="none"
                />
                <g
                  ref={(el) => {
                    flames.current[i] = el;
                  }}
                >
                  <path d="M0,0 C-9,-8 -7,-20 0,-36 C7,-20 9,-8 0,0 Z" fill="var(--color-blood)" />
                  <path
                    d="M0,-2 C-4.6,-7 -3.6,-14 0,-23 C3.6,-14 4.6,-7 0,-2 Z"
                    fill="var(--color-bone)"
                  />
                </g>
                <rect
                  x="-19"
                  y="-48"
                  width="38"
                  height="60"
                  fill="transparent"
                  className="outline-hidden focus-visible:stroke-bone/50"
                  role="button"
                  tabIndex={0}
                  aria-label={`Blow out candle ${i + 1}`}
                  data-cursor="hover"
                  onClick={() => blow.current(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      blow.current(i);
                    }
                  }}
                />
              </g>
            </g>
          ))}
        </svg>
      </div>

      <div ref={controls} className="mt-[5svh] flex flex-col items-center gap-4 text-center">
        <p className="font-mono text-[12px] tracking-[0.06em] text-bone md:text-[13px]">
          make a wish, Bangaram. then blow.
        </p>
        <button type="button" onClick={useMic} className="btn-mono">
          {micState === "on"
            ? "[ LISTENING... ]"
            : micState === "asking"
              ? "[ WAITING FOR MIC ]"
              : micState === "denied"
                ? "[ NO MIC ]"
                : "[ USE MIC ]"}
        </button>
        <span aria-hidden className="block h-px w-40 bg-bone/20">
          <span ref={level} className="block h-px origin-left scale-x-0 bg-blood" />
        </span>
        <button
          type="button"
          onClick={() => hint.current()}
          className={`font-mono text-[11px] tracking-[0.08em] underline decoration-1 underline-offset-4 transition-colors duration-300 hover:text-bone ${micState === "denied" ? "text-bone" : "text-ash"}`}
        >
          {micState === "denied"
            ? "no mic here. click the flames instead"
            : "can\u2019t blow? click the flames"}
        </button>
      </div>

      <div
        ref={dim}
        aria-hidden
        className="pointer-events-none invisible absolute inset-0 z-10 bg-ink opacity-0"
      />

      <div
        data-wish
        className="pointer-events-none invisible absolute inset-0 z-20 flex flex-col items-center justify-center px-[5vw] text-center"
      >
        <h2
          aria-label={WISH}
          className="font-display text-[clamp(3.2rem,11.5vw,13.5rem)] leading-[0.98] tracking-[-0.03em] text-bone"
        >
          {WISH.split(" ").map((word, w) => (
            <span key={w} aria-hidden className="inline-block whitespace-nowrap">
              {word.split("").map((ch, i) => (
                <span
                  key={i}
                  className="-mx-[0.02em] inline-block overflow-hidden px-[0.02em] pb-[0.16em] pt-[0.06em]"
                >
                  <span data-wish-letter className="inline-block">
                    {ch}
                  </span>
                </span>
              ))}
              {w < 2 && "\u00a0"}
            </span>
          ))}
        </h2>
        <p className="mask-line font-display text-[clamp(1.6rem,4vw,4rem)] italic leading-tight text-blood">
          <span data-wish-date className="block">
            21 · 12
          </span>
        </p>
      </div>
    </section>
  );
}
