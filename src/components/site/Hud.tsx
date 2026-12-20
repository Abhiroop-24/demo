import { useEffect, useState } from "react";
import { toggleSound, useSoundOn } from "@/lib/audio";

export const TOTAL_REELS = 11;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Fixed corner read-outs. The reel counter follows whichever section marked
 * with a `data-reel="<number>"` attribute crosses the middle of the screen.
 */
export function Hud({ screening }: { screening: boolean }) {
  const soundOn = useSoundOn();
  const [reel, setReel] = useState(1);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-reel]"));
    if (sections.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
          const n = Number(entry.target.dataset["reel"]);
          if (Number.isFinite(n)) setReel(n);
        }
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] select-none">
      <span className="hud-text absolute left-5 top-5">ARCHU.EXE</span>
      <span className="hud-text absolute right-5 top-5 flex items-center gap-2">
        21·12 — REC
        <span className="blink inline-block size-[7px] bg-blood" style={{ borderRadius: "50%" }} />
      </span>
      <span className="hud-text absolute bottom-5 left-5 tabular-nums">
        REEL {pad(screening ? reel : 0)} / {pad(TOTAL_REELS)}
      </span>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={soundOn}
        className="hud-text pointer-events-auto absolute bottom-5 right-5 -m-3 p-3 transition-colors duration-300 hover:text-bone"
      >
        SOUND {soundOn ? "ON" : "OFF"}
      </button>
    </div>
  );
}
