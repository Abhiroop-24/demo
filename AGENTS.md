## Project rules

- One long page: `src/routes/index.tsx` only composes sections. Each reel is its own component in `src/components/sections/` with a `data-reel="<n>"` attribute (the HUD counter reads it); global chrome (grain, cursor, HUD, smooth scroll, audio) lives in `src/components/site/`. Why: later reels get added one by one without touching each other.
- Motion goes through `src/lib/motion.ts` (GSAP + ScrollTrigger + useGSAP, registered once); scrolling is Lenis in `SmoothScroll`. Why: one ticker, one plugin registration.
- Canvas code takes colours from `src/lib/palette.ts`, which mirrors the tokens in `src/styles.css`; everything else uses the tokens. Why: canvas cannot read CSS tokens cheaply.
- Page-wide mood changes (colour drain, TV static, paper background) go through the channels in `src/lib/atmosphere.ts`, one channel per reel, rendered by `components/site/Atmosphere`; never put a filter or transform on a wrapper around the reels. Why: a filtered ancestor breaks the sticky/fixed layers, and separate channels keep reels from overwriting each other.
- A reel that holds on screen is a tall section with a `sticky top-0 h-svh` stage and a scrubbed timeline, not a ScrollTrigger pin. Why: no pin spacers, so Lenis and the HUD counter stay in step.
- Code that moves or freezes the page (replay, credits roll, fullscreen games) goes through `src/lib/scroll.ts`, which holds the Lenis instance. Why: Lenis and ScrollTrigger stay in step.
- Rules of the games, letter and candles live in `src/lib/arcade.ts`, free of UI, with tests in `src/test/arcade.test.ts`. Why: scores, ranks and answers can be checked without a browser.
