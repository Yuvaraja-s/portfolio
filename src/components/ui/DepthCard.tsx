import { ReactNode, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { PASS, PERSPECTIVE, useArrival, useArrivalMotion } from "./depthFlight";

type Props = {
  children: ReactNode;
  className?: string;
  /** Which side it drifts in from: -1 left, 1 right. */
  side?: -1 | 1;
};

/**
 * Makes any card travel through the 3D world as you scroll: in from far off
 * near the horizon, flat while you read it, then past the camera as you move
 * on. For cards that don't collide with neighbours (see CollideItem for those).
 */
export default function DepthCard({ children, className = "", side = 1 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const arrive = useArrivalMotion(useArrival(ref), side);

  // 0 while the card's centre is above 35% of the screen height, 1 once it has left the top.
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["center 0.35", "center -0.25"] });
  const z = useTransform([p, arrive.z], ([pv, za]: number[]) => pv * PASS + za);
  const y = useTransform([p, arrive.y], ([pv, ya]: number[]) => -pv * 60 + ya);
  const rotateX = useTransform([p, arrive.rotateX], ([pv, a]: number[]) => -pv * 10 + a);
  const opacity = useTransform([p, arrive.opacity], ([pv, a]: number[]) => (1 - Math.max(0, pv - 0.4) / 0.6) * a);

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x: arrive.x, y, z, rotateX, rotateY: arrive.rotateY, opacity, transformPerspective: PERSPECTIVE }}
    >
      {children}
    </motion.div>
  );
}
