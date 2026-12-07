import { useEffect } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { world } from "../../lib/world";
import { isOff } from "../../lib/testSwitches";

/**
 * Turns the page into panels floating in 3D space. A section rises out of
 * the depths tilted back as you approach, lies flat while you read it, and
 * flies past the camera as you move on. Alternate sections swing in from
 * opposite sides. Works on layout offsets, so it never fights other effects.
 */
/** Perspective distance set on <main>, in px. */
const PERSPECTIVE = 1400;
/** The furthest any part of a section may come toward the camera, in px. */
const NEAREST = PERSPECTIVE - 900;

export default function DepthScroll() {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || isOff("depth")) return;
    const main = document.querySelector("main");
    if (!main) return;
    const sections = Array.from(main.querySelectorAll<HTMLElement>(":scope > section"));
    let raf = 0;
    let strength = 1;
    const last = new Map<HTMLElement, string>();

    main.style.perspective = `${PERSPECTIVE}px`;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const vh = window.innerHeight;
      const center = window.scrollY + vh / 2;
      const mobile = window.innerWidth < 640;
      // Flatter while the tour is explaining something, so text stays crisp.
      const goal = (world.touring ? 0.25 : 1) * (mobile ? 0.6 : 1);
      strength += (goal - strength) * 0.08;
      main.style.perspectiveOrigin = `50% ${center}px`;

      sections.forEach((el, i) => {
        const top = el.offsetTop;
        const h = el.offsetHeight;
        const half = Math.min(h, vh) / 2;
        const incoming = Math.min(1.2, Math.max(0, (top + half - center) / vh));
        const leaving = Math.min(1.2, Math.max(0, (center - (top + h - half)) / vh));
        const side = i % 2 === 0 ? 1 : -1;
        let css = "";
        let opacity = 1;
        // Tilting swings one edge toward the camera by h·sin(angle). A tall
        // section (Work on a phone is ~8000px) would swing past the camera,
        // and the projection then blows up to millions of px: blank space
        // below the footer, and huge GPU layers that crashed iOS Safari.
        // So cap the angle to keep that edge well in front of the camera.
        const tilt = (deg: number, z: number) =>
          Math.min(deg, (Math.asin(Math.min(1, Math.max(0, (NEAREST - z) / h))) * 180) / Math.PI);
        if (incoming > 0.001) {
          const a = incoming * strength;
          css = `translate3d(0, ${a * 40}px, ${-a * 650}px) rotateX(${tilt(a * 24, -a * 650)}deg) rotateY(${side * a * 14}deg)`;
          opacity = 1 - Math.min(0.6, a * 0.55);
          el.style.transformOrigin = "50% 0%";
        } else if (leaving > 0.001 && i < sections.length - 1) {
          // The last section never flies past: only the footer follows it.
          const b = leaving * strength;
          css = `translate3d(0, 0, ${b * 260}px) rotateX(${-tilt(b * 16, b * 260)}deg) rotateY(${-side * b * 8}deg)`;
          opacity = 1 - Math.min(0.9, b * 0.85);
          el.style.transformOrigin = "50% 100%";
        }
        const key = css + opacity.toFixed(3);
        if (last.get(el) === key) return;
        last.set(el, key);
        el.style.transform = css;
        el.style.opacity = opacity >= 0.999 ? "" : String(opacity);
        el.style.willChange = css ? "transform, opacity" : "";
      });
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      main.style.perspective = "";
      main.style.perspectiveOrigin = "";
      sections.forEach((el) => {
        el.style.transform = "";
        el.style.opacity = "";
        el.style.willChange = "";
        el.style.transformOrigin = "";
      });
    };
  }, [reduced]);

  return null;
}
