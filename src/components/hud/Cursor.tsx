import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const HOT = "a, button, [role='button'], input, select, textarea, label, summary, [tabindex]:not([tabindex='-1'])";

/**
 * A minimal targeting reticle: a dot and a ring centred on the pointer, moving
 * as one, the ring turning to the accent over anything clickable. Not drawn on
 * touch screens or with reduced motion; text fields keep the text cursor.
 */
export default function Cursor() {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduced || !fine) return;
    const el = root.current!;
    document.documentElement.setAttribute("data-reticle", "");
    // The dot and ring are one mark, set together on every move: a ring that eased after the
    // pointer fell far behind it on heavy sections and read as two cursors.
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.removeAttribute("data-off");
      el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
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
      document.documentElement.removeAttribute("data-reticle");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  return (
    <div ref={root} className="reticle" data-off="" aria-hidden>
      <span className="reticle-ring">
        <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="9" cy="9" r="6" />
          <path d="M9 0v3M9 15v3M0 9h3M15 9h3" />
        </svg>
      </span>
      <span className="reticle-dot" />
    </div>
  );
}
