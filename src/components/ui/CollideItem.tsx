import { ReactNode, useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { world } from "../../lib/world";
import { audio } from "../../lib/audio";
import { PASS, PERSPECTIVE, useArrival, useArrivalMotion } from "./depthFlight";

type Props = {
  children: ReactNode;
  className?: string;
  /** Colour of the flash when the cards meet. */
  accent?: string;
  /** A card alone on its row: it flashes and flies off without sliding sideways. */
  solo?: boolean;
};

/** Scroll progress (0..1 while the card leaves) at which the cards touch. */
const CONTACT = 0.42;

/**
 * Wraps a card so that, as its section scrolls away, it slides toward the
 * middle of its row, meets its neighbours with a flash (and a shockwave
 * through the 3D stars), then flies past the camera. It arrives from far off
 * near the horizon (see depthFlight).
 * Scrolling back reverses it, so the cards land back in place.
 */
export default function CollideItem({ children, className = "", accent = "#4de3ff", solo = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [dx, setDx] = useState(0);

  // How far this card is from the middle of its grid: where the row meets.
  useLayoutEffect(() => {
    const el = ref.current;
    const grid = (el?.closest("[data-collide-grid]") as HTMLElement | null) ?? el?.parentElement;
    if (!el || !grid || solo) return;
    const measure = () => {
      const g = grid.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      // Untransformed width: the offset is relative, so transforms don't matter much.
      const off = g.left + g.width / 2 - (r.left + r.width / 2);
      setDx(Math.abs(off) < 8 ? 0 : off);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, [solo]);

  // Which side a card arrives from: its side of the grid, or alternating down a
  // single column (phones), so the stack weaves through space like the camera.
  const [side, setSide] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.parentElement) return;
    if (dx !== 0) setSide(dx > 0 ? -1 : 1);
    else setSide(Array.prototype.indexOf.call(el.parentElement.children, el) % 2 === 0 ? -1 : 1);
  }, [dx]);

  // Arrival: in from far off near the horizon, like the world's giant titles.
  const arrive = useArrivalMotion(useArrival(ref), side);

  // Departure: 0 when the card's centre is 30% down the screen, 1 once it has left the top.
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["center 0.3", "center -0.2"] });

  // Leaving, the row meets in the middle with a flash, then flies past the
  // camera the way the camera passes a title in the world.
  const zLeave = useTransform(p, [CONTACT, 1], [0, PASS]);
  const z = useTransform([zLeave, arrive.z], ([zl, za]: number[]) => zl + za);
  const xLeave = useTransform(p, [0, CONTACT, 0.58, 1], [0, dx * 0.5, dx * 0.36, dx * 0.2]);
  const x = useTransform([xLeave, arrive.x], ([xl, xa]: number[]) => xl + xa);
  const yLeave = useTransform(p, [0, CONTACT, 1], [0, -10, -60]);
  const y = useTransform([yLeave, arrive.y], ([yl, ya]: number[]) => yl + ya);
  const scale = useTransform(p, [0, CONTACT, 0.5, 1], [1, 0.95, 0.97, 1]);
  const scaleY = useTransform(p, [CONTACT - 0.04, CONTACT, CONTACT + 0.08], [1, dx === 0 ? 0.9 : 1, 1]);
  const rotateYLeave = useTransform(p, [0, CONTACT, 1], [0, dx > 0 ? 10 : dx < 0 ? -10 : 0, 0]);
  const rotateY = useTransform([rotateYLeave, arrive.rotateY], ([r, a]: number[]) => r + a);
  const rotateXLeave = useTransform(p, [CONTACT, 1], [0, -10]);
  const rotateX = useTransform([rotateXLeave, arrive.rotateX], ([r, a]: number[]) => r + a);
  const rotateZ = useTransform(p, [0.5, 1], [0, dx > 0 ? -6 : dx < 0 ? 6 : 0]);
  const opacityLeave = useTransform(p, [0, 0.62, 1], [1, 1, 0]);
  const opacity = useTransform([opacityLeave, arrive.opacity], ([o, a]: number[]) => o * a);
  const flash = useTransform(p, [CONTACT - 0.12, CONTACT, CONTACT + 0.16], [0, 1, 0]);

  // The moment of contact: one shockwave per row, only on the way down.
  const last = useRef(0);
  useMotionValueEvent(p, "change", (v) => {
    const prev = last.current;
    last.current = v;
    if (reduced || !(prev < CONTACT && v >= CONTACT)) return;
    const now = performance.now();
    if (now - world.shock.at < 400) return;
    const host = ref.current;
    const g = ((host?.closest("[data-collide-grid]") as HTMLElement | null) ?? host?.parentElement)?.getBoundingClientRect();
    const r = ref.current?.getBoundingClientRect();
    if (!g || !r) return;
    world.shock = {
      x: ((g.left + g.width / 2) / window.innerWidth) * 2 - 1,
      y: -((r.top + r.height / 2) / window.innerHeight) * 2 + 1,
      at: now,
    };
    audio.whoosh();
  });

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      ref={ref}
      className={`relative ${className}`}
      style={{ x, y, z, scale, scaleY, rotateX, rotateY, rotateZ, opacity, transformPerspective: PERSPECTIVE }}
    >
      {children}
      {/* The contact flash: a glow round the card and a bright seam on the side that touches. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 rounded-3xl"
        style={{
          opacity: flash,
          boxShadow: `0 0 0 1px ${accent}, 0 0 50px 4px ${accent}88, inset 0 0 40px ${accent}33`,
        }}
      />
      {dx !== 0 && (
        <motion.div
          aria-hidden
          className={`pointer-events-none absolute inset-y-6 z-10 w-[3px] rounded-full ${dx > 0 ? "-right-[2px]" : "-left-[2px]"}`}
          style={{
            opacity: flash,
            background: `linear-gradient(transparent, ${accent}, transparent)`,
            boxShadow: `0 0 24px 6px ${accent}`,
          }}
        />
      )}
    </motion.div>
  );
}
