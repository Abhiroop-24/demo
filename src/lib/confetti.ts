import { gsap } from "@/lib/motion";

type Burst = {
  x: number;
  y: number;
  count: number;
  colours: readonly string[];
  /** Mix in small "<3" hearts. */
  hearts?: boolean;
  /** Launch speed in px/s. */
  power?: number;
  size?: number;
};

const BIRTHDAY = ["2", "1", "1", "2"];
const GRAVITY = 1100;

/**
 * Throws digits (mostly 2, 1, 1, 2) from a point inside `host`, with gravity.
 * `host` must be positioned. The canvas removes itself when the last digit lands.
 */
export function burstDigits(host: HTMLElement, o: Burst): () => void {
  const w = host.clientWidth;
  const h = host.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || w === 0 || h === 0) return () => {};
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:30";
  host.appendChild(canvas);

  const size = o.size ?? 18;
  const power = o.power ?? 700;
  const box = Math.ceil(size * 2.4);
  const sprites = new Map<string, HTMLCanvasElement>();
  const sprite = (text: string, colour: string) => {
    const key = text + colour;
    const hit = sprites.get(key);
    if (hit) return hit;
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(box * dpr);
    const g = c.getContext("2d");
    if (g) {
      g.scale(dpr, dpr);
      g.font = `700 ${text.length > 1 ? size * 0.8 : size}px "JetBrains Mono", monospace`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = colour;
      g.fillText(text, box / 2, box / 2);
    }
    sprites.set(key, c);
    return c;
  };

  const parts = Array.from({ length: o.count }, () => {
    const roll = Math.random();
    const text =
      o.hearts && roll < 0.12
        ? "<3"
        : roll < 0.8
          ? (BIRTHDAY[Math.floor(Math.random() * 4)] ?? "2")
          : String(Math.floor(Math.random() * 10));
    const colour = o.colours[Math.floor(Math.random() * o.colours.length)] ?? "#c1121f";
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
    const speed = power * (0.3 + Math.random() * 0.7);
    return {
      img: sprite(text, colour),
      x: o.x,
      y: o.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 9,
      k: 0.7 + Math.random() * 0.8,
      life: 2.4 + Math.random() * 2,
    };
  });

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    gsap.ticker.remove(tick);
    canvas.remove();
  };
  function tick(_t: number, dt: number) {
    if (!ctx) return;
    const s = Math.min(dt, 50) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const p of parts) {
      if (p.life <= 0 || p.y > h + box) continue;
      alive++;
      p.vy += GRAVITY * s;
      p.vx *= 1 - 0.7 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.r += p.vr * s;
      p.life -= s;
      const cos = Math.cos(p.r) * dpr * p.k;
      const sin = Math.sin(p.r) * dpr * p.k;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.6));
      ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
      ctx.drawImage(p.img, -box / 2, -box / 2, box, box);
    }
    if (alive === 0) stop();
  }
  gsap.ticker.add(tick);
  return stop;
}
