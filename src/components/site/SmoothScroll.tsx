import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { registerLenis } from "@/lib/scroll";

/** Lenis smooth scroll driven by the GSAP ticker and synced to ScrollTrigger. */
export function SmoothScroll({ locked }: { locked: boolean }) {
  const lenisRef = useRef<Lenis | null>(null);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    registerLenis(lenis);
    // Late fonts and images can move sections; measure again once they are in.
    const refresh = () => ScrollTrigger.refresh();
    if (document.readyState === "complete") refresh();
    else window.addEventListener("load", refresh, { once: true });
    void document.fonts?.ready.then(refresh).catch(() => undefined);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    if (lockedRef.current) lenis.stop();

    return () => {
      window.removeEventListener("load", refresh);
      registerLenis(null);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (locked) {
      root.style.overflow = "hidden";
      lenisRef.current?.stop();
    } else {
      root.style.overflow = "";
      lenisRef.current?.start();
      ScrollTrigger.refresh();
    }
    return () => {
      root.style.overflow = "";
    };
  }, [locked]);

  return null;
}
