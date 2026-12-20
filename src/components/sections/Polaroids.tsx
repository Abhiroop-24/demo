import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { applyAtmosphere, atmosphere } from "@/lib/atmosphere";
import { noiseTile, seeded } from "@/lib/noise";
import { POLAROIDS } from "@/lib/polaroids";
import { DEVELOPED, PolaroidFrame } from "@/components/polaroids/PolaroidFrame";
import { Lightbox, type Origin } from "@/components/polaroids/Lightbox";
import { Pile } from "@/components/polaroids/Pile";

const COUNT = POLAROIDS.length;
const pad = (n: number) => String(n).padStart(2, "0");
/** Resting tilt of each print, -6 to 6 degrees, the same on every load. */
const REST = POLAROIDS.map((_, i) => seeded(i, 7) * 12 - 6);

/** Reel 06. The page turns to paper and the polaroids travel past and develop. */
export function Polaroids() {
  const section = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const texture = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const frameNo = useRef<HTMLSpanElement>(null);
  const tilt = useRef<number[]>(REST.map(() => 0));
  const [open, setOpen] = useState<{ index: number; origin: Origin } | null>(null);

  useEffect(() => {
    if (texture.current) texture.current.style.backgroundImage = `url(${noiseTile(160)})`;
  }, []);

  useGSAP(
    () => {
      const root = section.current;
      const host = stage.current;
      const track = wrap.current;
      if (!root || !host || !track) return;

      // Black to paper on the way in, paper to black on the way out.
      gsap.to(atmosphere, {
        paperIn: 1,
        ease: "none",
        onUpdate: applyAtmosphere,
        scrollTrigger: { trigger: root, start: "top 85%", end: "top 25%", scrub: true },
      });
      gsap.to(atmosphere, {
        paperOut: 1,
        ease: "none",
        onUpdate: applyAtmosphere,
        scrollTrigger: { trigger: root, start: "bottom 95%", end: "bottom 35%", scrub: true },
      });

      const count = { n: 0 };
      const title = gsap
        .timeline({ paused: true })
        .fromTo(
          "[data-rise]",
          { yPercent: 118 },
          { yPercent: 0, duration: 1.4, ease: "expo.out" },
          0,
        )
        .to(
          count,
          {
            n: COUNT,
            duration: 1.7,
            ease: "power2.out",
            onUpdate: () => {
              if (number.current) number.current.textContent = pad(Math.round(count.n));
            },
          },
          0.15,
        );
      ScrollTrigger.create({
        trigger: intro.current,
        start: "top 60%",
        once: true,
        onEnter: () => title.play(),
      });

      // The travelling track. Everything below is transforms written straight to the cards.
      const cards = gsap.utils.toArray<HTMLElement>("[data-card]", host);
      const photos = cards.map((c) => c.querySelector<HTMLElement>("[data-photo]"));
      const covers = cards.map((c) => c.querySelector<HTMLElement>("[data-cover]"));
      const developed = cards.map(() => false);
      const blurNow = cards.map(() => -1);
      const zNow = cards.map(() => -1);
      const nearNow = cards.map(() => false);
      let progress = 0;
      let frameNow = -1;

      const develop = (i: number) => {
        developed[i] = true;
        const photo = photos[i];
        const cover = covers[i];
        if (photo) {
          gsap.to(photo, {
            filter: DEVELOPED,
            duration: 1.2,
            ease: "power1.out",
            onComplete: () => {
              photo.style.filter = "";
            },
          });
        }
        if (cover) gsap.to(cover, { autoAlpha: 0, duration: 1.2, ease: "power1.out" });
      };

      const layout = () => {
        const vw = host.clientWidth;
        const vh = host.clientHeight;
        const size = cards[0]?.offsetWidth ?? 320;
        const gap = size * 1.28;
        const half = vw / 2;
        // The first print waits on the right of the stage, the second peeks in behind it.
        const start = vw * 0.3;
        const travel = start + (COUNT - 1) * gap + vw * 0.1;
        const amp = vh * 0.055;
        let nearest = 0;
        let nearestDist = Infinity;

        cards.forEach((card, i) => {
          const x = start + i * gap - progress * travel;
          const d = x / half;
          const a = Math.min(1, Math.abs(d));
          const e = a * a * (3 - 2 * a);
          const dir = d < 0 ? -1 : 1;
          const y = Math.sin((x / vw) * Math.PI * 2) * amp;
          const scale = 1.15 - 0.3 * e;
          const ry = -18 * e * dir;
          const rz = (REST[i] ?? 0) * e;
          tilt.current[i] = rz;
          card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          card.style.setProperty("--rz", `${rz.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);

          const blur = Math.round(1.5 * e * 2) / 2;
          if (blur !== blurNow[i]) {
            blurNow[i] = blur;
            card.style.filter = blur > 0 ? `blur(${blur}px)` : "none";
          }
          const z = 60 - Math.round(a * 40);
          if (z !== zNow[i]) {
            zNow[i] = z;
            card.style.zIndex = String(z);
          }
          const near = Math.abs(x) < half + size * 1.3;
          if (near !== nearNow[i]) {
            nearNow[i] = near;
            card.style.willChange = near ? "transform" : "auto";
          }
          const photo = photos[i];
          if (photo && near) {
            photo.style.transform = `translate3d(${(-8 * Math.max(-1, Math.min(1, d))).toFixed(2)}%, 0, 0)`;
          }
          // It develops once it reaches the middle, and stays developed.
          if (!developed[i] && x < size * 0.38) develop(i);
          if (Math.abs(x) < nearestDist) {
            nearestDist = Math.abs(x);
            nearest = i;
          }
        });

        if (nearest !== frameNow && frameNo.current) {
          frameNow = nearest;
          frameNo.current.textContent = pad(nearest + 1);
        }
      };

      layout();
      ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          progress = self.progress;
          layout();
        },
        onRefresh: (self) => {
          progress = self.progress;
          layout();
        },
      });
    },
    { scope: section },
  );

  const originOf = useCallback((index: number): Origin | null => {
    const frame = stage.current?.querySelectorAll<HTMLElement>("[data-card] [data-frame]")[index];
    if (!frame) return null;
    const rect = frame.getBoundingClientRect();
    const onScreen =
      rect.right > 0 &&
      rect.left < window.innerWidth &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight;
    return onScreen ? { rect, rotation: tilt.current[index] ?? 0 } : null;
  }, []);

  const view = (index: number) => {
    const origin = originOf(index);
    if (origin) setOpen({ index, origin });
  };

  return (
    <section ref={section} data-reel="6" className="relative bg-background text-foreground">
      <div
        ref={texture}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-multiply"
        style={{ backgroundSize: "160px 160px" }}
      />

      <div ref={intro} className="relative flex h-svh flex-col justify-center px-[7vw]">
        <p className="hud-text flex items-center gap-4">
          <span className="block h-px w-10 bg-blood" />
          REEL 06 — DEVELOPED FILM
        </p>
        <h2
          aria-label={`${COUNT} frames of you.`}
          className="mt-[2.4svh] font-display text-[clamp(2.9rem,10.5vw,13rem)] leading-[0.98] tracking-[-0.03em]"
        >
          <span aria-hidden className="mask-line">
            <span data-rise className="block">
              <span ref={number} className="italic tabular-nums text-blood">
                00
              </span>{" "}
              frames of you.
            </span>
          </span>
        </h2>
      </div>

      <div ref={wrap} className="relative h-[800svh]">
        <div
          ref={stage}
          className="sticky top-0 h-svh w-full overflow-hidden [--pw:min(40svh,70vw,420px)]"
          style={{ perspective: "1400px" }}
        >
          {POLAROIDS.map((photo, i) => (
            <div
              key={photo.id}
              data-card
              className={`absolute left-1/2 top-1/2 ${open?.index === i ? "opacity-0" : ""}`}
              style={{
                marginLeft: "calc(var(--pw) / -2)",
                marginTop: "calc(var(--pw) * -0.6025)",
                transform: "translate3d(200vw, 0, 0)",
              }}
            >
              <button
                type="button"
                data-cursor-label="VIEW"
                aria-label={`View photo ${i + 1}: ${photo.caption}`}
                onClick={() => view(i)}
                className="polaroid-lift outline-hidden focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-blood"
              >
                <PolaroidFrame
                  photo={photo}
                  captionSize="clamp(17px, calc(var(--pw) * 0.078), 30px)"
                  undeveloped
                />
              </button>
            </div>
          ))}
          <p className="hud-text pointer-events-none absolute inset-x-0 bottom-6 text-center tabular-nums">
            FRAME <span ref={frameNo}>01</span> / {pad(COUNT)}
          </p>
        </div>
      </div>

      <Pile photos={POLAROIDS} />

      {open && (
        <Lightbox
          photos={POLAROIDS}
          index={open.index}
          origin={open.origin}
          originOf={originOf}
          onIndex={(index) => setOpen((prev) => (prev ? { ...prev, index } : prev))}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
