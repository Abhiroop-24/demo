import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";
import { PALETTE } from "@/lib/palette";
import { burstDigits } from "@/lib/confetti";
import { jingle } from "@/lib/blip";

const GIFTS = [
  "one date. wherever you want. I'm paying, don't fight me on it.",
  "one long drive. your songs only. I won't touch the skip button, promise.",
  "hugs. as many as you want, anytime you ask.",
];
/** Share of the foil that must be gone before the rest lets go. */
const CLEAR_AT = 0.55;
const COLS = 22;
const ROWS = 11;

function Ticket({
  index,
  text,
  onReveal,
}: {
  index: number;
  text: string;
  onReveal: (el: HTMLElement) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reveal = useRef(onReveal);
  reveal.current = onReveal;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = el.clientWidth;
    const h = el.clientHeight;
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);

    // The foil: wine, fine diagonal hairlines, rows of her date.
    ctx.fillStyle = PALETTE.wine;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = PALETTE.burgundy;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -h; x < w; x += 6) {
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
    }
    ctx.stroke();
    ctx.fillStyle = PALETTE.burgundy;
    ctx.font = '500 9px "JetBrains Mono", monospace';
    for (let y = 14, row = 0; y < h; y += 18, row++) {
      for (let x = row % 2 ? -22 : 0; x < w; x += 58) ctx.fillText("21·12", x, y);
    }
    ctx.fillStyle = PALETTE.bone;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const word = "S C R A T C H";
    const tw = ctx.measureText(word).width;
    ctx.fillStyle = PALETTE.wine;
    ctx.fillRect(w / 2 - tw / 2 - 14, h / 2 - 15, tw + 28, 30);
    ctx.strokeStyle = PALETTE.bone;
    ctx.strokeRect(w / 2 - tw / 2 - 13.5, h / 2 - 14.5, tw + 27, 29);
    ctx.fillStyle = PALETTE.bone;
    ctx.fillText(word, w / 2, h / 2 + 1);
    el.style.backgroundColor = "transparent";

    const brush = Math.max(34, h * 0.24);
    const cells = new Uint8Array(COLS * ROWS);
    let cleared = 0;
    let down = false;
    let done = false;
    let lx = 0;
    let ly = 0;
    let rect = el.getBoundingClientRect();

    const mark = (x: number, y: number) => {
      const reach = brush / 2;
      const c0 = Math.max(0, Math.floor(((x - reach) / w) * COLS));
      const c1 = Math.min(COLS - 1, Math.floor(((x + reach) / w) * COLS));
      const r0 = Math.max(0, Math.floor(((y - reach) / h) * ROWS));
      const r1 = Math.min(ROWS - 1, Math.floor(((y + reach) / h) * ROWS));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const i = r * COLS + c;
          if (cells[i]) continue;
          const dx = ((c + 0.5) / COLS) * w - x;
          const dy = ((r + 0.5) / ROWS) * h - y;
          if (dx * dx + dy * dy <= reach * reach) {
            cells[i] = 1;
            cleared++;
          }
        }
      }
    };
    const scratch = (x: number, y: number) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brush;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(x, y);
      ctx.stroke();
      const steps = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / (brush / 3)));
      for (let s = 0; s <= steps; s++)
        mark(lx + ((x - lx) * s) / steps, ly + ((y - ly) * s) / steps);
      lx = x;
      ly = y;
      if (!done && cleared / cells.length >= CLEAR_AT) {
        done = true;
        el.style.pointerEvents = "none";
        gsap.to(el, { autoAlpha: 0, scale: 1.04, duration: 0.7, ease: "power2.out" });
        reveal.current(el);
      }
    };
    const onDown = (e: PointerEvent) => {
      rect = el.getBoundingClientRect();
      down = true;
      lx = e.clientX - rect.left;
      ly = e.clientY - rect.top;
      el.setPointerCapture(e.pointerId);
      scratch(lx + 0.01, ly);
    };
    const onMove = (e: PointerEvent) => {
      if (down) scratch(e.clientX - rect.left, e.clientY - rect.top);
    };
    const onUp = () => {
      down = false;
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const serial = `No. 2112-00${index + 1}`;
  return (
    <div data-ticket>
      <div className="relative flex min-h-[13.5rem] bg-bone text-ink">
        <span aria-hidden className="ticket-perf absolute inset-y-0 -left-[5px] w-[10px]" />
        <span aria-hidden className="ticket-perf absolute inset-y-0 -right-[5px] w-[10px]" />

        <div className="relative flex min-w-0 flex-1 flex-col justify-between px-7 py-5">
          <p className="flex justify-between font-mono text-[9px] uppercase leading-none tracking-[0.15em] text-ink/60">
            <span>FOR ARCHU</span>
            <span>GIFT 0{index + 1}</span>
          </p>
          <p className="py-4 font-display text-[clamp(1.35rem,1.85vw,1.9rem)] italic leading-[1.12]">
            {text}
          </p>
          <p className="font-mono text-[9px] uppercase leading-none tracking-[0.15em] text-blood">
            21 · 12 · from abhiroop
          </p>
          <canvas
            ref={canvas}
            data-cursor="hover"
            data-cursor-label="SCRATCH"
            aria-label={`Scratch to reveal gift ${index + 1}`}
            role="img"
            className="absolute inset-0 size-full touch-none select-none bg-wine"
          />
        </div>

        <div className="relative flex w-[3.4rem] shrink-0 items-center justify-center border-l border-dashed border-ink/40">
          <span className="rotate-90 whitespace-nowrap font-mono text-[10px] leading-none tracking-[0.15em] text-ink/75">
            {serial}
          </span>
        </div>
      </div>
      <p className="hud-text mt-4 text-[10px] normal-case tracking-[0.1em]">
        use it whenever you want, bujji.
      </p>
    </div>
  );
}

/** Reel 09. Three cinema tickets, three gifts under the foil. */
export function Coupons() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from("[data-rise]", {
        yPercent: 120,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: "[data-head]", start: "top 78%", once: true },
      });
      gsap.from("[data-ticket]", {
        y: 60,
        autoAlpha: 0,
        rotation: (i) => [-2, 1.5, -1][i] ?? 0,
        duration: 1.2,
        stagger: 0.14,
        ease: "expo.out",
        scrollTrigger: { trigger: "[data-tickets]", start: "top 82%", once: true },
      });
    },
    { scope: section },
  );

  const confetti = (foil: HTMLElement) => {
    const host = section.current;
    if (!host) return;
    const a = foil.getBoundingClientRect();
    const b = host.getBoundingClientRect();
    burstDigits(host, {
      x: a.left - b.left + a.width / 2,
      y: a.top - b.top + a.height / 2,
      count: 30,
      colours: [PALETTE.blood],
      power: 560,
      size: 16,
    });
    jingle([784, 988, 1175], 90);
  };

  return (
    <section
      ref={section}
      data-reel="9"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden bg-background px-[7vw] py-[16svh]"
    >
      <div data-head>
        <p className="hud-text flex items-center gap-4">
          <span className="block h-px w-10 bg-blood" />
          REEL 09 · FOR YOU
        </p>
        <h2 className="mask-line mt-[2.4svh] font-display text-[clamp(2.7rem,8.4vw,10rem)] leading-[0.98] tracking-[-0.03em] text-bone">
          <span data-rise className="block">
            three small things for you. <span className="italic text-blood">scratch them.</span>
          </span>
        </h2>
      </div>

      <div data-tickets className="mt-[8svh] grid gap-x-7 gap-y-10 lg:grid-cols-3">
        {GIFTS.map((text, i) => (
          <Ticket key={text} index={i} text={text} onReveal={confetti} />
        ))}
      </div>
    </section>
  );
}
