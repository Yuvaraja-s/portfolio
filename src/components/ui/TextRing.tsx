import { useId } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** Text running round a circle that turns as the page scrolls, with a mark in the middle. Position it with className (absolute or relative). */
export default function TextRing({ text, center, className = "" }: { text: string; center: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const reduced = usePrefersReducedMotion();
  const { scrollY } = useScroll();
  const turn = useSpring(useTransform(scrollY, (y) => y * 0.12), { stiffness: 120, damping: 30 });

  return (
    <div className={`pointer-events-none aspect-square ${className}`} aria-hidden>
      <motion.svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" style={{ rotate: reduced ? 0 : turn }}>
        <defs>
          <path id={id} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="#0b0c0f" stroke="#e0213f" strokeWidth="1.5" />
        <text fontSize="10.4" fontWeight="700" fill="#f2f4f7" fontFamily="Comic Neue, sans-serif">
          <textPath href={`#${id}`} textLength="286" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </motion.svg>
      <span className="absolute inset-0 flex items-center justify-center font-hero text-[2.1em] leading-none text-web-gold">{center}</span>
    </div>
  );
}
