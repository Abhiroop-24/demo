import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";

const TILE = 240;

/** Fixed film layers above everything: shifting grain, vignette, scanlines. */
export function FilmOverlays() {
  const grain = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = grain.current;
    if (!el) return;
    const c = document.createElement("canvas");
    c.width = TILE;
    c.height = TILE;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(TILE, TILE);
    const px = new Uint32Array(img.data.buffer);
    for (let i = 0; i < px.length; i++) {
      const v = (Math.random() * 255) | 0;
      const a = (Math.random() * 255) | 0;
      px[i] = (a << 24) | (v << 16) | (v << 8) | v;
    }
    ctx.putImageData(img, 0, 0);
    el.style.backgroundImage = `url(${c.toDataURL("image/png")})`;

    // A new random offset of the tile every frame reads as live grain.
    const tick = () => {
      const x = (Math.random() * TILE) | 0;
      const y = (Math.random() * TILE) | 0;
      el.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      <div
        ref={grain}
        className="absolute opacity-[0.08] will-change-transform"
        style={{ inset: -TILE, backgroundSize: `${TILE}px ${TILE}px` }}
      />
      <div className="film-scanlines absolute inset-0" />
      <div className="film-vignette absolute inset-0" />
    </div>
  );
}
