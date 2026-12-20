import { PALETTE } from "@/lib/palette";

/**
 * Renders a cut-out portrait as a field of ever-changing digits.
 * Every visible cell is a particle (home, spring offset, velocity, digit,
 * colour bucket). Glyphs are blitted from a pre-rendered atlas.
 */

const BUCKETS = 7;
const BIRTHDAY = [2, 1, 1, 2] as const;
const ALPHA_MIN = 0.15;
// Centre of her face, as a fraction of the source image.
const FACE = { x: 0.43, y: 0.54 };

const INTRO_FLIGHT = 1.7; // seconds each particle flies
const INTRO_STAGGER = 1.1; // seconds between nearest and farthest particle
const MOUSE_RADIUS = 130;
const SPRING = 0.006;
const DAMPING = 0.88;
const WAVE_SPEED = 1500; // px per second
const WAVE_BAND = 70;

type Wave = { x: number; y: number; t0: number };

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** shadows (burgundy) -> mids (blood) -> highlights (bone) */
function buildRamp(): string[] {
  const stops = [
    hexToRgb(PALETTE.burgundy),
    hexToRgb(PALETTE.blood),
    hexToRgb(PALETTE.bone),
  ] as const;
  const out: string[] = [];
  // Uneven on purpose: blood is far darker than bone, so the upper half of the
  // ramp gets more steps and skin tones separate from hair.
  const at = [0, 0.5, 1, 1.28, 1.52, 1.78, 2];
  for (let i = 0; i < BUCKETS; i++) {
    const t = at[i] ?? 2;
    const a = t <= 1 ? stops[0] : stops[1];
    const b = t <= 1 ? stops[1] : stops[2];
    const f = t <= 1 ? t : t - 1;
    const c = [0, 1, 2].map((k) => Math.round((a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * f));
    out.push(`rgb(${c[0]},${c[1]},${c[2]})`);
  }
  return out;
}

function rollDigit(): number {
  if (Math.random() < 0.15) return BIRTHDAY[(Math.random() * BIRTHDAY.length) | 0] ?? 2;
  return (Math.random() * 10) | 0;
}

export class AsciiPortrait {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly img = new Image();
  private ready = false;
  private destroyed = false;

  private w = 0;
  private h = 0;
  private dpr = 1;
  private cell = 9;
  private glyph = 0;
  private atlas: HTMLCanvasElement | null = null;
  /** Alpha bounding box of the cut-out, as fractions of the image. */
  private bbox = { x0: 0, y0: 0, x1: 1, y1: 1 };

  private n = 0;
  private hx = new Float32Array(0);
  private hy = new Float32Array(0);
  private ox = new Float32Array(0);
  private oy = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private sx = new Float32Array(0);
  private sy = new Float32Array(0);
  private delay = new Float32Array(0);
  private driftX = new Float32Array(0);
  private driftY = new Float32Array(0);
  private heat = new Float32Array(0);
  private next = new Float64Array(0);
  private digit = new Uint8Array(0);
  private bucket = new Uint8Array(0);

  private mouse = { x: 0, y: 0, active: false };
  private waves: Wave[] = [];
  private introAt = -1;
  private introDone = false;
  private pendingStart: number | null = null;
  private scroll = 0;
  private raf = 0;
  private running = false;
  private last = 0;

  constructor(canvas: HTMLCanvasElement, src: string) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d canvas unavailable");
    this.ctx = ctx;
    void this.load(src);
  }

  private async load(src: string) {
    const fonts = Promise.all([
      ...[400, 500, 700, 800].map((wgt) => document.fonts.load(`${wgt} 16px "JetBrains Mono"`)),
    ]).catch(() => undefined);
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 2500));
    const image = new Promise<void>((resolve, reject) => {
      this.img.onload = () => resolve();
      this.img.onerror = () => reject(new Error("portrait failed to load"));
      this.img.src = src;
    });
    try {
      await Promise.all([image, Promise.race([fonts, timeout])]);
    } catch {
      return;
    }
    if (this.destroyed) return;
    this.measureBBox();
    this.ready = true;
    this.build();
    if (this.pendingStart !== null) {
      const d = this.pendingStart;
      this.pendingStart = null;
      this.start(d);
    }
  }

  private measureBBox() {
    const W = 280;
    const H = Math.max(1, Math.round((W * this.img.naturalHeight) / this.img.naturalWidth));
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const cx = c.getContext("2d", { willReadFrequently: true });
    if (!cx) return;
    cx.drawImage(this.img, 0, 0, W, H);
    const data = cx.getImageData(0, 0, W, H).data;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if ((data[(y * W + x) * 4 + 3] ?? 0) / 255 < ALPHA_MIN) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 <= x0 || y1 <= y0) return;
    this.bbox = { x0: x0 / W, y0: y0 / H, x1: (x1 + 1) / W, y1: (y1 + 1) / H };
  }

  /** Call when the canvas' CSS size changes. */
  resize() {
    if (this.ready) this.build();
  }

  private build() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);

    const mobile = w < 768;
    this.cell = mobile ? 7 : 9;
    const cell = this.cell;
    const iw = this.img.naturalWidth;
    const ih = this.img.naturalHeight;
    const { x0, y0, x1, y1 } = this.bbox;
    const bw = (x1 - x0) * iw;
    const bh = (y1 - y0) * ih;

    // Placement of the full source image, in canvas px.
    let scale: number;
    let left: number;
    let top: number;
    if (mobile) {
      // Centred on her face in the upper part of the screen; the text sits below.
      scale = Math.min((0.56 * h) / bh, (1.5 * w) / bw);
      left = w / 2 - FACE.x * iw * scale;
      top = 0.1 * h - y0 * ih * scale;
    } else {
      // ~90% of the height, flush to the right and bottom edges.
      scale = Math.min((0.9 * h) / bh, (0.74 * w) / bw);
      left = w - x1 * iw * scale;
      top = h - y1 * ih * scale;
    }
    const imgW = iw * scale;
    const imgH = ih * scale;

    // One pixel of this buffer = one cell.
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return;
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(this.img, left / cell, top / cell, imgW / cell, imgH / cell);
    const data = octx.getImageData(0, 0, cols, rows).data;

    // Edges where the photo itself is cropped dissolve instead of ending in a line.
    const fadeLeft = imgW * 0.07;
    const fadeBottom = top + imgH < h - cell * 2 ? imgH * 0.16 : 0;

    const keep: number[] = [];
    const lums: number[] = [];
    const hist = new Uint32Array(256);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        const a = (data[i + 3] ?? 0) / 255;
        if (a < ALPHA_MIN) continue;
        const px = (c + 0.5) * cell;
        const py = (r + 0.5) * cell;
        let p = 1;
        if (fadeLeft > 0 && px - left < fadeLeft)
          p *= Math.pow(Math.max(0, (px - left) / fadeLeft), 1.4);
        if (fadeBottom > 0 && top + imgH - py < fadeBottom) {
          p *= Math.pow(Math.max(0, (top + imgH - py) / fadeBottom), 1.4);
        }
        if (p < 1 && Math.random() > p) continue;
        const lum =
          (0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0)) /
          255;
        keep.push(r * cols + c);
        lums.push(lum);
        hist[Math.min(255, (lum * 255) | 0)] = (hist[Math.min(255, (lum * 255) | 0)] ?? 0) + 1;
      }
    }

    // Stretch contrast between the 3rd and 97th percentile.
    const n = keep.length;
    let lo = 0;
    let hi = 255;
    let acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += hist[i] ?? 0;
      if (acc >= n * 0.03) {
        lo = i;
        break;
      }
    }
    acc = 0;
    for (let i = 255; i >= 0; i--) {
      acc += hist[i] ?? 0;
      if (acc >= n * 0.03) {
        hi = i;
        break;
      }
    }
    const loF = lo / 255;
    const span = Math.max(0.05, (hi - lo) / 255);
    // Cumulative share of cells at or below each luminance: used to spread the
    // tones so hair, skin and highlights each get their own part of the ramp.
    const cdf = new Float32Array(256);
    acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += hist[i] ?? 0;
      cdf[i] = n > 0 ? acc / n : 0;
    }

    this.n = n;
    this.hx = new Float32Array(n);
    this.hy = new Float32Array(n);
    this.ox = new Float32Array(n);
    this.oy = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.sx = new Float32Array(n);
    this.sy = new Float32Array(n);
    this.delay = new Float32Array(n);
    this.driftX = new Float32Array(n);
    this.driftY = new Float32Array(n);
    this.heat = new Float32Array(n);
    this.next = new Float64Array(n);
    this.digit = new Uint8Array(n);
    this.bucket = new Uint8Array(n);

    const faceX = left + FACE.x * imgW;
    const faceY = top + FACE.y * imgH;
    let maxDist = 1;
    const now = performance.now();
    for (let k = 0; k < n; k++) {
      const idx = keep[k] ?? 0;
      const c = idx % cols;
      const r = (idx - c) / cols;
      const x = (c + 0.5) * cell;
      const y = (r + 0.5) * cell;
      this.hx[k] = x;
      this.hy[k] = y;
      const lum = lums[k] ?? 0;
      const linear = Math.pow(Math.min(1, Math.max(0, (lum - loF) / span)), 0.6);
      const rank = cdf[Math.min(255, (lum * 255) | 0)] ?? 0;
      const t = linear * 0.15 + rank * 0.85;
      this.bucket[k] = Math.min(BUCKETS - 1, (t * BUCKETS) | 0);
      this.digit[k] = rollDigit();
      this.next[k] = now + Math.random() * 400;
      // Dust: anywhere on screen, and a little beyond it.
      this.sx[k] = (Math.random() * 1.3 - 0.15) * w;
      this.sy[k] = (Math.random() * 1.3 - 0.15) * h;
      const d = Math.hypot(x - faceX, y - faceY);
      this.delay[k] = d;
      if (d > maxDist) maxDist = d;
      // Scroll-out: up and away from her face.
      this.driftX[k] = ((x - faceX) / w) * 620 + (Math.random() - 0.5) * 260;
      this.driftY[k] = -(140 + Math.random() * h * 0.75);
    }
    for (let k = 0; k < n; k++) {
      this.delay[k] = ((this.delay[k] ?? 0) / maxDist) * INTRO_STAGGER;
    }

    this.buildAtlas();
  }

  private buildAtlas() {
    const g = Math.ceil(this.cell * this.dpr);
    this.glyph = g;
    const atlas = document.createElement("canvas");
    atlas.width = g * 10;
    atlas.height = g * BUCKETS;
    const a = atlas.getContext("2d");
    if (!a) return;
    const ramp = buildRamp();
    const fontPx = this.cell * this.dpr;
    a.textAlign = "center";
    a.textBaseline = "middle";
    for (let b = 0; b < BUCKETS; b++) {
      // Weight climbs with brightness, so highlights are set heavier than shadows.
      const weight = b >= BUCKETS - 1 ? 800 : b >= BUCKETS - 2 ? 700 : b >= 2 ? 500 : 400;
      a.font = `${weight} ${fontPx}px "JetBrains Mono", ui-monospace, monospace`;
      a.fillStyle = ramp[b] ?? PALETTE.blood;
      for (let d = 0; d < 10; d++) {
        a.fillText(String(d), d * g + g / 2, b * g + g / 2 + fontPx * 0.04);
      }
    }
    this.atlas = atlas;
  }

  /** Begin the assembly: dust flies home, nearest to her face first. */
  start(delayMs = 0) {
    if (!this.ready) {
      this.pendingStart = delayMs;
      return;
    }
    if (this.introAt >= 0) return;
    this.introAt = performance.now() + delayMs;
    this.introDone = false;
    this.setRunning(true);
  }

  /** Scatter the digits again and let the face reassemble. */
  replay(delayMs = 0) {
    if (!this.ready) return;
    this.introAt = performance.now() + delayMs;
    this.introDone = false;
    this.setRunning(true);
  }

  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } else {
      cancelAnimationFrame(this.raf);
    }
  }

  /** 0 = at rest, 1 = fully dissolved by scrolling. */
  setScroll(p: number) {
    this.scroll = Math.min(1, Math.max(0, p));
  }

  pointer(x: number, y: number) {
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.active = true;
  }

  pointerOut() {
    this.mouse.active = false;
  }

  shockwave(x: number, y: number) {
    if (this.waves.length > 3) this.waves.shift();
    this.waves.push({ x, y, t0: performance.now() });
  }

  destroy() {
    this.destroyed = true;
    this.setRunning(false);
  }

  private frame = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(50, now - this.last);
    this.last = now;
    const step = dt / 16.667;

    const { ctx, atlas, glyph: g, dpr, w, h, n } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!atlas || this.introAt < 0) return;

    const sp = this.scroll;
    const alpha = Math.min(1, Math.max(0, 1 - sp * 1.2));
    if (alpha <= 0.004) return;
    ctx.globalAlpha = alpha;
    const se = Math.pow(sp, 1.35);

    const tIntro = (now - this.introAt) / 1000;
    const intro = !this.introDone;
    if (intro && tIntro > INTRO_STAGGER + INTRO_FLIGHT) this.introDone = true;

    const damp = Math.pow(DAMPING, step);
    const k = SPRING * step;
    const heatDecay = Math.pow(0.93, step);
    const m = this.mouse;
    const R = MOUSE_RADIUS;
    const R2 = R * R;

    // Live shockwaves: [x, y, radius, power]
    const reach = Math.hypot(w, h);
    const waves = this.waves;
    for (let i = waves.length - 1; i >= 0; i--) {
      const wv = waves[i];
      if (wv && ((now - wv.t0) / 1000) * WAVE_SPEED > reach) waves.splice(i, 1);
    }
    const wc = waves.length;

    const { hx, hy, ox, oy, vx, vy, sx, sy, delay, driftX, driftY, heat, next, digit, bucket } =
      this;
    const top = BUCKETS - 1;

    for (let i = 0; i < n; i++) {
      if (now >= (next[i] as number)) {
        digit[i] = rollDigit();
        next[i] = now + 60 + Math.random() * 340;
      }

      let x = (hx[i] as number) + (ox[i] as number);
      let y = (hy[i] as number) + (oy[i] as number);
      if (intro) {
        const p = (tIntro - (delay[i] as number)) / INTRO_FLIGHT;
        if (p < 1) {
          const rest = p <= 0 ? 1 : Math.pow(2, -10 * p); // 1 - expo.out
          x += ((sx[i] as number) - (hx[i] as number)) * rest;
          y += ((sy[i] as number) - (hy[i] as number)) * rest;
        }
      }

      let ax = 0;
      let ay = 0;
      let hot = heat[i] as number;

      if (m.active) {
        const dx = x - m.x;
        const dy = y - m.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1;
          const f = 1 - d / R;
          ax += (dx / d) * f * f * 3.2;
          ay += (dy / d) * f * f * 3.2;
          if (f > hot) hot = f;
        }
      }

      for (let j = 0; j < wc; j++) {
        const wv = waves[j] as Wave;
        const radius = ((now - wv.t0) / 1000) * WAVE_SPEED;
        const dx = x - wv.x;
        const dy = y - wv.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const band = Math.abs(d - radius);
        if (band < WAVE_BAND) {
          const f = (1 - band / WAVE_BAND) * 9 * Math.max(0, 1 - radius / (reach * 0.8));
          ax += (dx / d) * f;
          ay += (dy / d) * f;
          const glow = (1 - band / WAVE_BAND) * 0.7;
          if (glow > hot) hot = glow;
        }
      }

      // Damped spring back to the home cell.
      const nvx = ((vx[i] as number) + ax * step - (ox[i] as number) * k) * damp;
      const nvy = ((vy[i] as number) + ay * step - (oy[i] as number) * k) * damp;
      vx[i] = nvx;
      vy[i] = nvy;
      ox[i] = (ox[i] as number) + nvx * step;
      oy[i] = (oy[i] as number) + nvy * step;
      heat[i] = hot * heatDecay;

      if (se > 0) {
        x += (driftX[i] as number) * se;
        y += (driftY[i] as number) * se;
      }
      if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;

      let b = bucket[i] as number;
      if (hot > 0.03) b += ((top - b) * Math.min(1, hot * 1.7) + 0.5) | 0;
      ctx.drawImage(
        atlas,
        (digit[i] as number) * g,
        b * g,
        g,
        g,
        (x * dpr - g / 2) | 0,
        (y * dpr - g / 2) | 0,
        g,
        g,
      );
    }
    ctx.globalAlpha = 1;
  };
}
