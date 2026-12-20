import { useRef } from "react";
import { Draggable, gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import type { Polaroid } from "@/lib/polaroids";
import { PolaroidFrame } from "./PolaroidFrame";

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** The end of the roll: every print drops onto the table, and she can throw them around. */
export function Pile({ photos }: { photos: readonly Polaroid[] }) {
  const area = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = area.current;
      if (!el) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-pile]", el);
      gsap.set(cards, { autoAlpha: 0 });
      const draggables: Draggable[] = [];
      let alive = true;

      const drop = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const size = cards[0]?.offsetWidth ?? 200;
        // Wide screens keep the left clear for the handwritten note.
        const spreadX = w >= 768 ? Math.min(w * 0.26, 400) : Math.max(30, w / 2 - size * 0.8);
        const spreadY = Math.max(24, Math.min(h / 2 - size * 1.05, 170));
        cards.forEach((card, i) => {
          const tx = rand(-spreadX, spreadX);
          const ty = rand(-spreadY, spreadY);
          const rot = rand(-24, 24);
          card.style.zIndex = String(i + 1);
          gsap
            .timeline({ delay: i * 0.11 })
            .fromTo(
              card,
              {
                x: tx + rand(-70, 70),
                y: ty - h * 1.15,
                rotation: rot + rand(-35, 35),
                scale: 1.4,
                autoAlpha: 1,
              },
              { x: tx, y: ty, rotation: rot, scale: 1, duration: 0.62, ease: "power2.in" },
            )
            // The slight bounce as it meets the table.
            .to(card, { y: ty - 12, duration: 0.11, ease: "power2.out" })
            .to(card, { y: ty, duration: 0.15, ease: "power2.in" })
            .call(() => {
              if (!alive) return;
              card.style.willChange = "auto";
              draggables.push(
                ...Draggable.create(card, {
                  type: "x,y",
                  inertia: true,
                  bounds: el,
                  edgeResistance: 0.78,
                  zIndexBoost: true,
                  onPress: () => {
                    card.style.willChange = "transform";
                    gsap.to(card, { scale: 1.06, duration: 0.25, ease: "power2.out" });
                  },
                  onRelease: () => {
                    gsap.to(card, { scale: 1, duration: 0.5, ease: "power2.out" });
                  },
                  onThrowComplete: () => {
                    card.style.willChange = "auto";
                  },
                }),
              );
            });
        });
      };

      ScrollTrigger.create({ trigger: el, start: "top 55%", once: true, onEnter: drop });
      return () => {
        alive = false;
        draggables.forEach((d) => d.kill());
      };
    },
    { scope: area },
  );

  return (
    <div
      ref={area}
      className="relative isolate h-svh w-full overflow-hidden [--pw:min(23svh,36vw,220px)]"
    >
      <p className="pointer-events-none absolute left-[7vw] top-[11svh] max-w-[70vw] -rotate-3 font-hand text-[clamp(26px,3vw,42px)] leading-[0.95] text-foreground md:bottom-[13svh] md:top-auto md:max-w-[18vw]">
        go on, throw them around. they're all you anyway.
      </p>
      {photos.map((photo) => (
        <div
          key={photo.id}
          data-pile
          data-lenis-prevent
          data-cursor="hover"
          data-cursor-label="DRAG"
          className="invisible absolute left-1/2 top-[54%] will-change-transform md:left-[60%]"
          style={{ marginLeft: "calc(var(--pw) / -2)", marginTop: "calc(var(--pw) * -0.6025)" }}
        >
          <PolaroidFrame photo={photo} captionSize="calc(var(--pw) * 0.086)" />
        </div>
      ))}
    </div>
  );
}
