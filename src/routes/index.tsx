import { useCallback, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Atmosphere } from "@/components/site/Atmosphere";
import { Cursor } from "@/components/site/Cursor";
import { FilmOverlays } from "@/components/site/FilmOverlays";
import { Hud } from "@/components/site/Hud";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { Soundtrack } from "@/components/site/Soundtrack";
import { Gate } from "@/components/sections/Gate";
import { Hero } from "@/components/sections/Hero";
import { ActOne } from "@/components/sections/ActOne";
import { ActTwo } from "@/components/sections/ActTwo";
import { ActThree } from "@/components/sections/ActThree";
import { ActFour } from "@/components/sections/ActFour";
import { Polaroids } from "@/components/sections/Polaroids";
import { ActFive } from "@/components/sections/ActFive";
import { Arcade } from "@/components/sections/Arcade";
import { Coupons } from "@/components/sections/Coupons";
import { Letter } from "@/components/sections/Letter";
import { Candles } from "@/components/sections/Candles";
import { Credits } from "@/components/sections/Credits";

const TITLE = "Archana — a private screening · 21.12";
const DESCRIPTION =
  "A film about Archu. One viewer only. Screening on the twenty-first of December.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/**
 * One long page. Each reel is its own component under components/sections and
 * carries a `data-reel` number that the HUD counter reads.
 */
function Index() {
  const [screening, setScreening] = useState(false);
  const [gateGone, setGateGone] = useState(false);
  const reveal = useCallback(() => setScreening(true), []);
  const done = useCallback(() => setGateGone(true), []);

  return (
    <main className="relative bg-background text-foreground">
      <SmoothScroll locked={!gateGone} />
      <Soundtrack />

      {!gateGone && <Gate onReveal={reveal} onDone={done} />}

      <Hero active={screening} />
      <ActOne />
      <ActTwo />
      <ActThree />
      <ActFour />
      <Polaroids />
      <ActFive />
      <Arcade />
      <Coupons />
      <Letter />
      <Candles />
      <Credits />

      <Hud screening={screening} />
      <Atmosphere />
      <FilmOverlays />
      <Cursor />
    </main>
  );
}
