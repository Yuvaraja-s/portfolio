import { Children, ReactNode, useEffect, useRef } from "react";
import { motion, MotionValue, useMotionValue, useSpring } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const RANGE = 320; // px within which the cursor pulls a card
const PULL = 18; // max px a card drifts toward the cursor

function GravityItem({
  children,
  index,
  gx,
  gy,
  still,
}: {
  children: ReactNode;
  index: number;
  gx: MotionValue<number>;
  gy: MotionValue<number>;
  still: boolean;
}) {
  const x = useSpring(gx, { stiffness: 90, damping: 12, mass: 0.6 });
  const y = useSpring(gy, { stiffness: 90, damping: 12, mass: 0.6 });
  return (
    <motion.div style={{ x, y }}>
      <motion.div
        animate={still ? undefined : { y: [0, -7, 0, 4, 0], rotate: [0, 0.6, 0, -0.6, 0] }}
        transition={{ duration: 6 + index * 0.9, repeat: Infinity, ease: "easeInOut", delay: -index * 1.3 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/**
 * Floating gravity cards: each child bobs on its own slow orbit and is
 * pulled toward the cursor when it comes near, springing back after.
 */
export default function GravityGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  const items = Children.toArray(children);
  const ref = useRef<HTMLDivElement>(null);
  const still = usePrefersReducedMotion();
  const offsets = useRef<{ x: MotionValue<number>; y: MotionValue<number> }[]>([]);
  // Hooks can't be called in a loop of variable length, so create the motion values once.
  const mvx = [useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0)];
  const mvy = [useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0)];
  offsets.current = items.map((_, i) => ({ x: mvx[i % 6], y: mvy[i % 6] }));

  useEffect(() => {
    if (still) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !ref.current) return;
      const cards = Array.from(ref.current.children) as HTMLElement[];
      cards.forEach((el, i) => {
        const o = offsets.current[i];
        if (!o) return;
        const r = el.getBoundingClientRect();
        // measure from the resting centre (remove the current pull)
        const cx = r.left + r.width / 2 - o.x.get();
        const cy = r.top + r.height / 2 - o.y.get();
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const d = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - d / RANGE);
        const k = d > 1 ? (f * f * PULL) / d : 0;
        o.x.set(dx * k);
        o.y.set(dy * k);
      });
    };
    const reset = () => offsets.current.forEach((o) => (o.x.set(0), o.y.set(0)));
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", reset);
    };
  }, [still]);

  return (
    <div ref={ref} className={className}>
      {items.map((child, i) => (
        <GravityItem key={i} index={i} gx={offsets.current[i].x} gy={offsets.current[i].y} still={still}>
          {child}
        </GravityItem>
      ))}
    </div>
  );
}
