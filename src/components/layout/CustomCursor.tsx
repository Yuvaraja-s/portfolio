import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

export default function CustomCursor() {
  const maskRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const active = !isMobile && !reducedMotion;

  useEffect(() => {
    if (!active) return;

    const mask = maskRef.current;
    if (!mask) return;

    const setX = gsap.quickTo(mask, "x", { duration: 0.2, ease: "power3.out" });
    const setY = gsap.quickTo(mask, "y", { duration: 0.2, ease: "power3.out" });
    const setRotate = gsap.quickTo(mask, "rotate", { duration: 0.4, ease: "power3.out" });

    let lastX = window.innerWidth / 2;

    const onMove = (e: MouseEvent) => {
      setX(e.clientX);
      setY(e.clientY);
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      setRotate(gsap.utils.clamp(-16, 16, dx * 0.6));
    };

    const onOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest("a, button, [data-cursor-hover]");
      mask.classList.toggle("scale-125", Boolean(target));
      mask.classList.toggle("cursor-alert", Boolean(target));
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
    <div
      ref={maskRef}
      className="pointer-events-none fixed left-0 top-0 z-[100] h-8 w-8 -translate-x-1/2 -translate-y-1/2 scale-100 transition-transform duration-150 ease-out"
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="h-full w-full drop-shadow-[0_0_8px_rgba(228,18,58,0.65)]">
        {/* mask head silhouette */}
        <path
          d="M16 1.5 C23 1.5 28.5 7.5 28.5 15 C28.5 23 22.5 30 16 30.5 C9.5 30 3.5 23 3.5 15 C3.5 7.5 9 1.5 16 1.5 Z"
          fill="#05070d"
          stroke="#ff2242"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* center seam */}
        <line x1="16" y1="3.5" x2="16" y2="28.5" stroke="#ff2242" strokeOpacity="0.5" strokeWidth="1.6" />
        {/* big, bold, high-contrast oval eye lenses — the trait that reads as "mask" at a glance */}
        <ellipse
          className="mask-eye"
          cx="10.5"
          cy="14.5"
          rx="5"
          ry="7.2"
          transform="rotate(-22 10.5 14.5)"
          fill="#f4f1e8"
          stroke="#020308"
          strokeWidth="1.6"
        />
        <ellipse
          className="mask-eye"
          cx="21.5"
          cy="14.5"
          rx="5"
          ry="7.2"
          transform="rotate(22 21.5 14.5)"
          fill="#f4f1e8"
          stroke="#020308"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
}
