import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const HOT = "a, button, [role='button'], input, select, textarea, label, summary, [tabindex]:not([tabindex='-1'])";

/**
 * A minimal targeting reticle: a dot exactly on the pointer and a ring that
 * follows it (0.18 lerp), turning red over anything clickable. Not drawn on
 * touch screens or with reduced motion; text fields keep the text cursor.
 */
export default function Cursor() {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduced || !fine) return;
    const el = root.current!;
    document.documentElement.setAttribute("data-reticle", "");
    const p = { x: -100, y: -100 }, r = { x: -100, y: -100 };
    let raf = 0, last = 0;
    const tick = (t: number) => {
      // 0.18 per 60 Hz frame, scaled by real time so a slow frame rate does not leave the ring behind.
      const k = 1 - Math.pow(1 - 0.18, Math.min(10, last ? ((t - last) / 1000) * 60 : 1));
      last = t;
      r.x += (p.x - r.x) * k;
      r.y += (p.y - r.y) * k;
      ring.current!.style.transform = `translate(${r.x}px, ${r.y}px)`;
      raf = Math.abs(p.x - r.x) + Math.abs(p.y - r.y) > 0.2 ? requestAnimationFrame(tick) : ((last = 0), 0);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.removeAttribute("data-off");
      p.x = e.clientX;
      p.y = e.clientY;
      dot.current!.style.transform = `translate(${p.x}px, ${p.y}px)`;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      el.toggleAttribute("data-hot", !!t?.closest?.(HOT));
    };
    const leave = () => el.setAttribute("data-off", "");
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeAttribute("data-reticle");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  return (
    <div ref={root} className="reticle" data-off="" aria-hidden>
      <span ref={ring} className="reticle-ring">
        <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="9" cy="9" r="6" />
          <path d="M9 0v3M9 15v3M0 9h3M15 9h3" />
        </svg>
      </span>
      <span ref={dot} className="reticle-dot" />
    </div>
  );
}
