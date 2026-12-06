import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** A glass ring that trails a solid dot, and swells over anything clickable. */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const active = !isMobile && !reducedMotion;

  useEffect(() => {
    if (!active) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3.out" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3.out" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    const onOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest("a, button, input, label, [data-cursor-hover]");
      ring.dataset.hover = target ? "true" : "false";
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    document.documentElement.classList.add("cursor-none-custom");

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      document.documentElement.classList.remove("cursor-none-custom");
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      <div
        ref={ringRef}
        data-hover="false"
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[300] -ml-5 -mt-5 h-10 w-10 rounded-full border border-white/40 bg-white/[0.04] backdrop-blur-[2px] transition-[width,height,margin,border-color,background-color] duration-300 data-[hover=true]:-ml-8 data-[hover=true]:-mt-8 data-[hover=true]:h-16 data-[hover=true]:w-16 data-[hover=true]:border-web-cyan/80 data-[hover=true]:bg-web-cyan/10"
      />
      <div
        ref={dotRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[301] -ml-1 -mt-1 h-2 w-2 rounded-full bg-web-red shadow-[0_0_12px_rgba(224, 168, 78,0.9)]"
      />
    </>
  );
}
