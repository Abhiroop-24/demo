import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { PALETTE } from "@/lib/palette";
import { blip, jingle } from "@/lib/blip";
import {
  applyCatch,
  CATCHES,
  comboMultiplier,
  pickCatch,
  rankFor,
  ROUND_SECONDS,
  type CatchType,
} from "@/lib/arcade";

const BEST_KEY = "archu.tooth-rush.best";
const MONO = '"JetBrains Mono", monospace';
const MOLAR =
  "M-0.7,-0.3 C-0.78,-0.92 -0.2,-0.9 0,-0.66 C0.2,-0.9 0.78,-0.92 0.7,-0.3 C0.66,0.15 0.56,0.4 0.5,0.82 C0.46,1 0.26,0.98 0.24,0.62 C0.22,0.3 0.12,0.18 0,0.18 C-0.12,0.18 -0.22,0.3 -0.24,0.62 C-0.26,0.98 -0.46,1 -0.5,0.82 C-0.56,0.4 -0.66,0.15 -0.7,-0.3 Z";
const HEART =
  "M0,0.82 C-1.25,0 -0.98,-0.92 -0.46,-0.84 C-0.18,-0.8 0,-0.56 0,-0.38 C0,-0.56 0.18,-0.8 0.46,-0.84 C0.98,-0.92 1.25,0 0,0.82 Z";

const readBest = () => {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};
const writeBest = (n: number) => {
  try {
    window.localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* private mode */
  }
};

/** Draws one falling thing, centred, into a square sprite of side 2.4r. */
function makeSprite(type: CatchType, r: number, dpr: number) {
  const c = document.createElement("canvas");
  const side = Math.ceil(r * 2.4 * dpr);
  c.width = c.height = side;
  const g = c.getContext("2d");
  if (!g) return c;
  const unit = () => g.setTransform(r * dpr, 0, 0, r * dpr, side / 2, side / 2);
  const px = () => g.setTransform(dpr, 0, 0, dpr, side / 2, side / 2);
  unit();
  g.lineJoin = "round";
  if (type === "molar") {
    g.fillStyle = PALETTE.bone;
    g.fill(new Path2D(MOLAR));
    g.strokeStyle = PALETTE.ash;
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(-0.34, -0.5);
    g.quadraticCurveTo(-0.5, -0.3, -0.44, -0.02);
    g.stroke();
  } else if (type === "heart") {
    g.fillStyle = PALETTE.blood;
    g.fill(new Path2D(HEART));
    g.strokeStyle = PALETTE.bone;
    g.lineWidth = 0.07;
    g.beginPath();
    g.arc(-0.42, -0.36, 0.22, Math.PI * 1.05, Math.PI * 1.55);
    g.stroke();
  } else if (type === "token") {
    g.fillStyle = PALETTE.bone;
    g.beginPath();
    g.arc(0, 0, 0.9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = PALETTE.blood;
    g.lineWidth = 0.07;
    g.beginPath();
    g.arc(0, 0, 0.72, 0, Math.PI * 2);
    g.stroke();
    px();
    g.fillStyle = PALETTE.blood;
    g.font = `800 ${r * 0.82}px ${MONO}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("21", 0, r * 0.04);
  } else if (type === "candy") {
    g.fillStyle = PALETTE.burgundy;
    g.strokeStyle = PALETTE.bone;
    g.lineWidth = 0.06;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 0.48, 0);
      g.lineTo(s * 1.02, -0.42);
      g.lineTo(s * 0.9, 0);
      g.lineTo(s * 1.02, 0.42);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.fillStyle = PALETTE.wine;
    g.beginPath();
    g.ellipse(0, 0, 0.58, 0.44, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.clip();
    g.beginPath();
    for (const x of [-0.42, -0.08, 0.26]) {
      g.moveTo(x, -0.6);
      g.lineTo(x + 0.3, 0.6);
    }
    g.stroke();
    g.restore();
    g.beginPath();
    g.ellipse(0, 0, 0.58, 0.44, 0, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.fillStyle = PALETTE.bone;
    g.fillRect(-0.68, -0.88, 1.36, 1.76);
    g.strokeStyle = PALETTE.ash;
    g.lineWidth = 0.05;
    g.beginPath();
    for (const y of [0.02, 0.26, 0.5]) {
      g.moveTo(-0.46, y);
      g.lineTo(y > 0.4 ? 0.1 : 0.46, y);
    }
    g.stroke();
    px();
    g.fillStyle = PALETTE.blood;
    g.font = `800 ${r * 0.46}px ${MONO}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("VIVA", 0, -r * 0.42);
  }
  return c;
}

type Result = { score: number; best: number; record: boolean };

/** Game 2. She runs the dental tray; forty-five seconds of falling teeth. */
export function ToothRush() {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scoreEl = useRef<HTMLSpanElement>(null);
  const timeEl = useRef<HTMLSpanElement>(null);
  const comboEl = useRef<HTMLSpanElement>(null);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);

  useEffect(() => setBest(readBest()), []);

  useEffect(() => {
    const box = host.current;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!box || !el || !ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    let left = 0;
    let r = 24;
    let trayW = 150;
    let sprites = {} as Record<CatchType, HTMLCanvasElement>;
    const measure = () => {
      const rect = box.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      left = rect.left;
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
      r = Math.max(20, Math.min(34, W * 0.034));
      trayW = Math.max(104, Math.min(190, W * 0.16));
      sprites = {
        molar: makeSprite("molar", r, dpr),
        heart: makeSprite("heart", r, dpr),
        token: makeSprite("token", r, dpr),
        candy: makeSprite("candy", r, dpr),
        viva: makeSprite("viva", r, dpr),
      };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);

    type Item = { type: CatchType; x: number; y: number; vy: number; rot: number; vr: number };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; col: string };
    type Note = { x: number; y: number; text: string; life: number; col: string };
    let items: Item[] = [];
    let sparks: Spark[] = [];
    let notes: Note[] = [];
    let trayX = W / 2;
    let targetX = W / 2;
    let dir = 0;
    let score = 0;
    let streak = 0;
    let warm = 1.1;
    let time = ROUND_SECONDS;
    let spawnIn = 0;
    let shake = 0;
    let flash = 0;
    let over = false;
    let shown = { score: -1, time: -1, mult: -1 };

    const onPointer = (e: PointerEvent) => {
      targetX = e.clientX - left;
    };
    const held = new Set<string>();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      if (e.type === "keydown") held.add(e.key);
      else held.delete(e.key);
      dir = (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0);
    };
    box.addEventListener("pointermove", onPointer);
    box.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    const burst = (x: number, y: number, col: string, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 80 + Math.random() * 260;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 120,
          life: 0.35 + Math.random() * 0.4,
          col,
        });
      }
    };

    const caught = (it: Item, trayY: number) => {
      const out = applyCatch(it.type, score, streak);
      score = out.score;
      streak = out.streak;
      if (out.gained > 0) {
        const col = it.type === "heart" ? PALETTE.blood : PALETTE.bone;
        burst(it.x, trayY - 8, col, it.type === "molar" ? 9 : 16);
        notes.push({ x: it.x, y: trayY - 26, text: `+${out.gained}`, life: 0.8, col });
        blip(it.type === "molar" ? 620 : it.type === "heart" ? 820 : 1040, 60);
      } else if (it.type === "candy") {
        flash = 0.4;
        notes.push({ x: it.x, y: trayY - 26, text: "cavity!", life: 1, col: PALETTE.bone });
        blip(170, 160, 0, "sawtooth");
      } else {
        shake = 0.45;
        notes.push({ x: it.x, y: trayY - 26, text: "-3  VIVA", life: 1, col: PALETTE.bone });
        blip(110, 240, 0, "sawtooth");
      }
    };

    const tick = (_t: number, dtMs: number) => {
      const dt = Math.min(dtMs, 50) / 1000;
      const trayY = H - 58;
      const k = 1 - time / ROUND_SECONDS;

      if (warm > 0) warm -= dt;
      else if (!over) {
        time -= dt;
        spawnIn -= dt;
        if (spawnIn <= 0) {
          spawnIn = 0.6 - 0.34 * k + Math.random() * 0.1;
          items.push({
            type: pickCatch(Math.random()),
            x: r * 1.4 + Math.random() * (W - r * 2.8),
            y: -r * 1.4,
            vy: H * (0.36 + 0.5 * k) * (0.85 + Math.random() * 0.3),
            rot: (Math.random() - 0.5) * 0.8,
            vr: (Math.random() - 0.5) * 2.4,
          });
        }
        if (time <= 0) {
          time = 0;
          over = true;
          const before = readBest();
          const record = score > before;
          if (record) writeBest(score);
          setBest(Math.max(before, score));
          setResult({ score, best: Math.max(before, score), record });
          jingle([523, 659, 784, 1047], 110);
        }
      }

      if (dir !== 0) targetX += dir * W * 1.15 * dt;
      targetX = Math.max(trayW / 2, Math.min(W - trayW / 2, targetX));
      trayX += (targetX - trayX) * Math.min(1, dt * 20);

      items = items.filter((it) => {
        it.y += it.vy * dt;
        it.rot += it.vr * dt;
        if (
          !over &&
          it.y + r * 0.6 >= trayY - 10 &&
          it.y - r * 0.6 <= trayY + 14 &&
          Math.abs(it.x - trayX) < trayW / 2 + r * 0.25
        ) {
          caught(it, trayY);
          return false;
        }
        return it.y < H + r * 2;
      });
      sparks = sparks.filter((s) => {
        s.vy += 900 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        return s.life > 0;
      });
      notes = notes.filter((n) => {
        n.y -= 46 * dt;
        n.life -= dt;
        return n.life > 0;
      });
      shake = Math.max(0, shake - dt);
      flash = Math.max(0, flash - dt);

      // Draw.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const sx = shake > 0 ? (Math.random() - 0.5) * 22 * (shake / 0.45) : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * 16 * (shake / 0.45) : 0;
      ctx.translate(sx, sy);

      ctx.strokeStyle = PALETTE.burgundy;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, trayY + 26.5);
      ctx.lineTo(W, trayY + 26.5);
      ctx.stroke();

      const side = r * 2.4;
      for (const it of items) {
        const cos = Math.cos(it.rot) * dpr;
        const sin = Math.sin(it.rot) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, (it.x + sx) * dpr, (it.y + sy) * dpr);
        ctx.drawImage(sprites[it.type], -side / 2, -side / 2, side, side);
      }
      ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);

      // The dental tray.
      const half = trayW / 2;
      ctx.fillStyle = PALETTE.burgundy;
      ctx.strokeStyle = PALETTE.bone;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(trayX - half, trayY - 10);
      ctx.lineTo(trayX - half + 12, trayY + 10);
      ctx.lineTo(trayX + half - 12, trayY + 10);
      ctx.lineTo(trayX + half, trayY - 10);
      ctx.stroke();
      ctx.fillRect(trayX - half + 13, trayY + 2, trayW - 26, 7);
      ctx.strokeRect(trayX - 5, trayY + 10.5, 10, 16);

      for (const s of sparks) {
        ctx.globalAlpha = Math.min(1, s.life / 0.3);
        ctx.fillStyle = s.col;
        ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 13px ${MONO}`;
      for (const n of notes) {
        ctx.globalAlpha = Math.min(1, n.life / 0.35);
        ctx.fillStyle = n.col;
        ctx.fillText(n.text, n.x, n.y);
      }
      ctx.globalAlpha = 1;
      if (warm > 0) {
        ctx.fillStyle = PALETTE.ash;
        ctx.font = `500 12px ${MONO}`;
        ctx.fillText("READY, DOCTOR?", W / 2, H * 0.42);
      }
      if (flash > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (flash / 0.4) * 0.45;
        ctx.fillStyle = PALETTE.blood;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      // Read-outs only touch the DOM when a number changes.
      const secs = Math.ceil(time);
      const mult = comboMultiplier(streak);
      if (shown.score !== score && scoreEl.current)
        scoreEl.current.textContent = String(score).padStart(3, "0");
      if (shown.time !== secs && timeEl.current)
        timeEl.current.textContent = String(secs).padStart(2, "0");
      if (shown.mult !== mult && comboEl.current)
        comboEl.current.textContent = mult > 1 ? `COMBO x${mult}` : "";
      shown = { score, time: secs, mult };
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      box.removeEventListener("pointermove", onPointer);
      box.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [round]);

  const again = () => {
    setResult(null);
    setRound((n) => n + 1);
    blip(440, 60);
  };

  return (
    <div ref={host} className="absolute inset-0 touch-none select-none">
      <canvas
        ref={canvas}
        aria-label="Tooth Rush playfield"
        role="img"
        className="absolute inset-0 size-full"
      />

      <div className="pointer-events-none absolute inset-x-5 top-4 flex items-start justify-between">
        <p className="hud-text tabular-nums text-bone">
          SCORE <span ref={scoreEl}>000</span>
          <span ref={comboEl} className="ml-4 text-blood" />
        </p>
        <p className="hud-text tabular-nums text-bone">
          <span className="mr-4 text-ash">BEST {String(best).padStart(3, "0")}</span>
          TIME <span ref={timeEl}>{ROUND_SECONDS}</span>
        </p>
      </div>
      {!result && (
        <p className="hud-text pointer-events-none absolute inset-x-5 bottom-3 text-center text-[9px] md:text-[11px]">
          molar +{CATCHES.molar.points} · heart +{CATCHES.heart.points} · 21 +{CATCHES.token.points}{" "}
          · candy {CATCHES.candy.points} · viva {CATCHES.viva.points}
        </p>
      )}

      {result && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-[3.5svh] bg-background/85 px-6 text-center">
          <p className="hud-text">{result.record ? "NEW BEST" : "TIME"}</p>
          <p className="font-display text-[clamp(5rem,17vw,15rem)] leading-[0.9] tracking-[-0.03em] text-bone tabular-nums">
            {result.score}
          </p>
          <p className="font-display text-[clamp(1.5rem,3.4vw,3.2rem)] italic leading-tight text-blood">
            {rankFor(result.score)}
          </p>
          <p className="hud-text tabular-nums">BEST {String(result.best).padStart(3, "0")}</p>
          <button type="button" onClick={again} className="btn-mono btn-mono-red mt-2">
            [ AGAIN ]
          </button>
        </div>
      )}
    </div>
  );
}
