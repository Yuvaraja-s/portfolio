import { CSSProperties, ReactNode, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { world } from "../../lib/world";

type Props = {
  children: ReactNode;
  className?: string;
  /** Glow colour; when set, the card becomes a cursor-lit glow card. */
  accent?: string;
  /** Also tint the 3D world with the accent while hovered. */
  tintWorld?: boolean;
  max?: number;
};

const spring = { stiffness: 200, damping: 20, mass: 0.4 };

/** Glass card with 3D tilt and an optional cursor-following glow. */
export default function TiltCard({ children, className = "", accent, tintWorld = false, max = 8 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(useTransform(ry, [-0.5, 0.5], [max, -max]), spring);
  const rotateY = useSpring(useTransform(rx, [-0.5, 0.5], [-max, max]), spring);

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    if (reducedMotion) return;
    rx.set((e.clientX - rect.left) / rect.width - 0.5);
    ry.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const onMouseEnter = () => {
    if (tintWorld && accent) world.accent = accent;
  };

  const onMouseLeave = () => {
    rx.set(0);
    ry.set(0);
    if (tintWorld) world.accent = null;
  };

  const style: CSSProperties & Record<string, unknown> = reducedMotion
    ? {}
    : { rotateX, rotateY, transformPerspective: 1000 };
  if (accent) style["--accent"] = accent;

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onMouseEnter}
      onBlur={onMouseLeave}
      style={style as never}
      className={`${accent ? "glow-card" : "glass"} ${className}`}
    >
      {children}
    </motion.div>
  );
}
