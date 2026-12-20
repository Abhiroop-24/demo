import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { registerAtmosphere, staticLevel } from "@/lib/atmosphere";
import { noiseTile } from "@/lib/noise";

const TILE = 128;
const ZOOM = 2;

/**
 * Fixed mood layers driven by lib/atmosphere: a sheet that drains the colour
 * out of everything beneath it (HUD included) and TV static.
 */
export function Atmosphere() {
  const gray = useRef<HTMLDivElement>(null);
  const noise = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const g = gray.current;
    const n = noise.current;
    if (!g || !n) return;
    n.style.backgroundImage = `url(${noiseTile(TILE)})`;
    registerAtmosphere({ gray: g, noise: n });
    const tick = () => {
      if (staticLevel() < 0.004) return;
      const x = (Math.random() * TILE * ZOOM) | 0;
      const y = (Math.random() * TILE * ZOOM) | 0;
      n.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      registerAtmosphere(null);
    };
  }, []);

  return (
    <>
      <div ref={gray} aria-hidden className="pointer-events-none fixed inset-0 z-[75] hidden" />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[76] overflow-hidden">
        <div
          ref={noise}
          className="absolute opacity-0 will-change-transform"
          style={{
            inset: -TILE * ZOOM,
            backgroundSize: `${TILE * ZOOM}px ${TILE * ZOOM}px`,
            imageRendering: "pixelated",
          }}
        />
      </div>
    </>
  );
}
