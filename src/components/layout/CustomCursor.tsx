import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** A glass ring that trails a solid dot, and swells over anything clickable. */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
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

    // The ring names what a click or drag will do: an element's data-cursor
    // (e.g. "Drag"), "Open" for links that leave the site, or nothing.
    const onOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      const named = el?.closest<HTMLElement>("[data-cursor]");
      const target = el?.closest("a, button, input, label, [data-cursor-hover]");
      const external = target?.matches("a[target=_blank]") ?? false;
      // The nearest control wins: a button inside a card isn't the card.
      const control = target && (!named || named.contains(target)) && target !== named;
      const text = control ? (external ? "Open" : "") : named?.dataset.cursor ?? "";
      ring.dataset.hover = target || text ? "true" : "false";
      ring.dataset.label = text ? "true" : "false";
      if (label.current && text && label.current.textContent !== text) label.current.textContent = text;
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
        data-label="false"
        aria-hidden
        className="group/cursor pointer-events-none fixed left-0 top-0 z-[300] -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/[0.04] backdrop-blur-[2px] transition-[width,height,margin,border-color,background-color] duration-300 data-[hover=true]:-ml-8 data-[hover=true]:-mt-8 data-[hover=true]:h-16 data-[hover=true]:w-16 data-[hover=true]:border-web-champagne/80 data-[hover=true]:bg-web-champagne/10 data-[label=true]:-ml-11 data-[label=true]:-mt-11 data-[label=true]:h-[5.5rem] data-[label=true]:w-[5.5rem] data-[label=true]:border-web-gold/80 data-[label=true]:bg-ink-950/70"
      >
        <span
          ref={label}
          className="scale-75 font-mono text-[10px] font-semibold tracking-[0.18em] text-paper opacity-0 transition-[opacity,transform] duration-300 group-data-[label=true]/cursor:scale-100 group-data-[label=true]/cursor:opacity-100"
        />
      </div>
      <div
        ref={dotRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[301] -ml-1 -mt-1 h-2 w-2 rounded-full bg-web-gold shadow-[0_0_12px_rgba(213,168,75,0.9)]"
      />
    </>
  );
}
