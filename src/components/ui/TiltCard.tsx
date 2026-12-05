import { ReactNode, useRef } from "react";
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
  /** Max tilt in degrees. */
  max?: number;
  /** How far (px) the card is pulled toward the cursor. */
  magnet?: number;
  /** Holographic foil shine that follows the cursor. */
  holo?: boolean;
};

const spring = { stiffness: 200, damping: 20, mass: 0.4 };

/**
 * Magnetic 3D tilt card. The glass (or glow) surface is a separate backplate
 * so the card itself can keep `preserve-3d`: children given a translateZ
 * (e.g. `[transform:translateZ(40px)]`) float above it as parallax layers.
 */
export default function TiltCard({
  children,
  className = "",
  accent,
  tintWorld = false,
  max = 8,
  magnet = 10,
  holo = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), spring);
  const x = useSpring(useTransform(px, [-0.5, 0.5], [-magnet, magnet]), spring);
  const y = useSpring(useTransform(py, [-0.5, 0.5], [-magnet, magnet]), spring);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    el.style.setProperty("--hx", `${fx * 100}%`);
    el.style.setProperty("--hy", `${fy * 100}%`);
    if (reducedMotion) return;
    px.set(fx - 0.5);
    py.set(fy - 0.5);
  };

  const onEnter = () => {
    if (tintWorld && accent) world.accent = accent;
  };

  const onLeave = () => {
    px.set(0);
    py.set(0);
    if (tintWorld) world.accent = null;
  };

  const style: Record<string, unknown> = reducedMotion
    ? {}
    : { rotateX, rotateY, x, y, transformPerspective: 1000 };
  if (accent) style["--accent"] = accent;

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      style={style as never}
      className={`tilt-host ${className}`}
    >
      <div aria-hidden className={`tilt-plate ${accent ? "glow-card" : "glass"}`} />
      {holo && <div aria-hidden className="tilt-plate holo-shine" />}
      {children}
    </motion.div>
  );
}
