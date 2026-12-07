import { ReactNode, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/**
 * A seamless marquee that speeds up and leans with scroll speed, and runs
 * backwards while you scroll up. Children are rendered twice so the loop
 * never shows a seam.
 */
export default function VelocityMarquee({ children, speed = 3, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const reduced = usePrefersReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(velocity, [-2500, 0, 2500], [-5, 0, 5], { clamp: false });
  const skew = useTransform(velocity, [-2500, 0, 2500], [8, 0, -8]);
  const pos = useMotionValue(0);
  const dir = useRef(1);
  // Percent of one copy; -50% of the doubled row is exactly one copy.
  const x = useTransform(pos, (v) => `${((((v % 50) + 50) % 50) - 50).toFixed(3)}%`);

  useAnimationFrame((_, delta) => {
    if (reduced) return;
    const b = boost.get();
    if (b < -0.05) dir.current = -1;
    else if (b > 0.05) dir.current = 1;
    // `speed` is percent of one copy per second.
    pos.set(pos.get() - dir.current * speed * (1 + Math.abs(b)) * (delta / 1000));
  });

  return (
    <motion.div className={`flex w-max whitespace-nowrap ${className}`} style={{ x, skewX: reduced ? 0 : skew }}>
      <div className="flex shrink-0">{children}</div>
      <div className="flex shrink-0" aria-hidden>
        {children}
      </div>
    </motion.div>
  );
}
