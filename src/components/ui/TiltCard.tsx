import { ReactNode, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { world } from "../../lib/world";
import { isOff } from "../../lib/testSwitches";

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

/** Glass thickness: edge layers stacked behind the face, 2.5px apart. */
const EDGE_LAYERS = [1, 2, 3, 4, 5, 6, 7, 8];

const canHover = typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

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
  const reducedMotion = usePrefersReducedMotion() || isOff("cards");
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const tilt = max * 1.5;
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [tilt, -tilt]), spring);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-tilt, tilt]), spring);
  const lift = useSpring(1, spring);
  const hovering = useRef(false);
  const seed = useRef(Math.random() * 10);

  // Phones have no hover: let the card rock slowly on its own so its depth shows.
  useAnimationFrame((t) => {
    if (canHover || reducedMotion || hovering.current) return;
    const s = t / 1000 + seed.current;
    px.set(Math.sin(s * 0.7) * 0.28);
    py.set(Math.cos(s * 0.55) * 0.22);
  });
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
    hovering.current = true;
    lift.set(1.035);
    if (tintWorld && accent) world.accent = accent;
  };

  const onLeave = () => {
    hovering.current = false;
    lift.set(1);
    px.set(0);
    py.set(0);
    if (tintWorld) world.accent = null;
  };

  const style: Record<string, unknown> = reducedMotion
    ? {}
    : { rotateX, rotateY, x, y, scale: lift, transformPerspective: 900 };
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
      {/* Desktop only: on phones these stacked 3D layers, one set per card,
          used more graphics memory than iOS Safari allows and crashed the page. */}
      {!reducedMotion && canHover && (
        <>
          {/* A soft glow floating under the card; it shifts as the card turns. */}
          <div aria-hidden className="tilt-plate tilt-shadow" />
          {/* The glass edge: layers stacked behind the face give the card thickness. */}
          {EDGE_LAYERS.map((n) => (
            <div
              key={n}
              aria-hidden
              className="tilt-plate tilt-edge"
              style={{ transform: `translateZ(${-n * 2.5}px)`, opacity: 1 - n * 0.08 }}
            />
          ))}
        </>
      )}
      <div aria-hidden className={`tilt-plate ${accent ? "glow-card" : "glass"}`} />
      {holo && <div aria-hidden className="tilt-plate holo-shine" />}
      {children}
    </motion.div>
  );
}
