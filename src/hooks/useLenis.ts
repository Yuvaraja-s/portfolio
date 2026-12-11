import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { intro } from "../lib/intro";

gsap.registerPlugin(ScrollTrigger);

let instance: Lenis | null = null;

/** The live Lenis instance, or null when smooth scrolling is off (reduced motion). */
export function getLenis(): Lenis | null {
  return instance;
}

const cinematicEase = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Scrolls to a y offset. Uses a long, eased Lenis glide when available so the
 * scroll-driven camera gets a proper fly-through; falls back to an instant jump.
 */
export function scrollToY(y: number, duration = 1.6, onComplete?: () => void) {
  if (instance) {
    instance.scrollTo(y, { duration, easing: cinematicEase, force: true, onComplete: () => onComplete?.() });
  } else {
    window.scrollTo({ top: y, behavior: "auto" });
    onComplete?.();
  }
}

/** Smooth page scrolling. Off with reduced motion, or when `enabled` is false (e.g. inside a preview frame). */
export function useLenis(enabled = true) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || !enabled) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      anchors: { offset: -72 },
    });
    instance = lenis;

    // Hold the page still behind the boot loader until the visitor enters.
    if (!intro.hasEntered()) lenis.stop();
    const unsubscribe = intro.subscribe(() => {
      if (intro.hasEntered()) lenis.start();
    });

    lenis.on("scroll", ScrollTrigger.update);

    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      unsubscribe();
      gsap.ticker.remove(update);
      lenis.destroy();
      instance = null;
    };
  }, [reducedMotion, enabled]);
}
