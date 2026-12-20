import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/motion";
import { blip } from "@/lib/blip";
import { GameScreen } from "@/components/arcade/GameScreen";
import { MemoryGame } from "@/components/arcade/MemoryGame";
import { Quiz } from "@/components/arcade/Quiz";
import { ToothRush } from "@/components/arcade/ToothRush";

type GameId = "memory" | "rush" | "quiz";

const boxed = (title: string) => {
  const bar = `+${"-".repeat(title.length + 4)}+`;
  return `${bar}\n|  ${title}  |\n${bar}`;
};

const CABINETS: ReadonlyArray<{ id: GameId; title: string; art: string; text: string }> = [
  {
    id: "memory",
    title: "MEMORY.EXE",
    art: "[21] [  ] [12] [  ]\n[  ] [<3] [  ] [21]\n[12] [  ] [<3] [  ]",
    text: "sixteen cards. eight photos of you, twice. find the pairs before I get jealous of the photos.",
  },
  {
    id: "rush",
    title: "DR. ARCHU'S TOOTH RUSH",
    art: "  o     <3      21\n     o      x\n   \\__________/",
    text: "forty-five seconds on the dental tray. catch molars, hearts and 21s. dodge the candy and the vivas.",
  },
  {
    id: "quiz",
    title: "HOW WELL DO YOU KNOW US?",
    art: "Q 01 / 07  ________?\n[A] ___    [B] ___\n[C] ___    [D] ___",
    text: "seven questions about us. wrong answers will be roasted. the last one is a trap, a nice one.",
  },
];

/** Reel 08. Three small games in three cabinets. */
export function Arcade() {
  const section = useRef<HTMLElement>(null);
  const cabinets = useRef<Partial<Record<GameId, HTMLDivElement | null>>>({});
  const [open, setOpen] = useState<{ id: GameId; from: DOMRect } | null>(null);

  useGSAP(
    () => {
      gsap.from("[data-rise]", {
        yPercent: 120,
        duration: 1.3,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: "[data-head]", start: "top 78%", once: true },
      });
      gsap.from("[data-cabinet]", {
        y: 70,
        autoAlpha: 0,
        duration: 1.2,
        stagger: 0.12,
        ease: "expo.out",
        clearProps: "transform",
        scrollTrigger: { trigger: "[data-cabinets]", start: "top 82%", once: true },
      });
    },
    { scope: section },
  );

  const play = (id: GameId) => {
    const el = cabinets.current[id];
    if (!el) return;
    blip(740, 70);
    setOpen({ id, from: el.getBoundingClientRect() });
  };
  const game = open ? CABINETS.find((c) => c.id === open.id) : undefined;

  return (
    <section ref={section} data-reel="8" className="relative bg-background px-[7vw] py-[16svh]">
      <div data-head>
        <p className="hud-text flex items-center gap-4">
          <span className="block h-px w-10 bg-blood" />
          REEL 08 — THE ARCADE
        </p>
        <h2 className="mt-[2.4svh] font-display text-[clamp(3.4rem,11vw,13rem)] leading-[0.98] tracking-[-0.03em] text-bone">
          <span className="mask-line">
            <span data-rise className="block">
              Play with me.
            </span>
          </span>
        </h2>
        <p className="mask-line mt-[1.4svh] font-display text-[clamp(1.25rem,2.4vw,2.4rem)] italic leading-tight text-blood">
          <span data-rise className="block">
            three games. no pressure. (there is pressure.)
          </span>
        </p>
      </div>

      <div data-cabinets className="mt-[9svh] grid gap-5 md:grid-cols-3">
        {CABINETS.map((c, i) => (
          <div
            key={c.id}
            data-cabinet
            ref={(el) => {
              cabinets.current[c.id] = el;
            }}
            className="group flex min-h-[25rem] flex-col border border-bone p-6 transition-colors duration-500 hover:border-blood md:min-h-[30rem] md:p-7"
          >
            <p className="hud-text flex justify-between">
              <span>CABINET 0{i + 1}</span>
              <span className="text-blood">INSERT LOVE</span>
            </p>
            <pre
              aria-hidden
              className="mt-8 font-mono text-[11px] leading-[1.5] text-wine transition-colors duration-500 group-hover:text-blood md:text-[13px]"
            >
              {c.art}
            </pre>
            <pre
              aria-hidden
              className="mt-8 font-mono text-[10px] leading-[1.25] text-bone md:text-[12px]"
            >
              {boxed(c.title)}
            </pre>
            <h3 className="sr-only">{c.title}</h3>
            <p className="mt-6 max-w-[34ch] font-mono text-[12px] leading-[1.7] text-ash">
              {c.text}
            </p>
            <button
              type="button"
              onClick={() => play(c.id)}
              className="btn-mono btn-mono-red mt-auto self-start"
            >
              [ PLAY ]
            </button>
          </div>
        ))}
      </div>

      {open && game && (
        <GameScreen
          title={game.title}
          from={open.from}
          backTo={() => cabinets.current[open.id]?.getBoundingClientRect() ?? null}
          onClosed={() => setOpen(null)}
        >
          {open.id === "memory" ? <MemoryGame /> : open.id === "rush" ? <ToothRush /> : <Quiz />}
        </GameScreen>
      )}
    </section>
  );
}
