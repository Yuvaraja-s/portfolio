import { RefObject } from "react";
import { MotionValue, useScroll, useTransform } from "framer-motion";

/**
 * Cards travel like the giant titles in the 3D world: they appear far off near
 * the horizon, glide in toward you as you scroll, land flat where you read
 * them, then fly past the camera as you move on.
 *
 * Each card carries its own perspective (PERSPECTIVE), so it can travel deep
 * without tilting a whole section, which made huge GPU layers on iOS.
 */
export const PERSPECTIVE = 1200;
/** How far back a card starts, in px: about half size on screen. */
const FAR = 1400;
/** How high it starts, as if sitting on the horizon. */
const RISE = 380;
/** How far toward the camera it flies when leaving. */
export const PASS = 340;

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Scroll progress for a card: `depth` is 1 when it is just below the screen
 * and eases to 0 as it lands (its top halfway up the screen).
 */
export function useArrival(ref: RefObject<HTMLElement>) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.5"] });
  return useTransform(scrollYProgress, (v) => ease(1 - Math.min(1, Math.max(0, v))));
}

/** The arrival part of a card's transform, for a card coming in from `side` (-1 left, 1 right). */
export function useArrivalMotion(depth: MotionValue<number>, side: number) {
  return {
    z: useTransform(depth, (d) => -d * FAR),
    y: useTransform(depth, (d) => -d * RISE),
    x: useTransform(depth, (d) => side * d * 40),
    rotateX: useTransform(depth, (d) => d * 16),
    rotateY: useTransform(depth, (d) => -side * d * 10),
    opacity: useTransform(depth, (d) => 1 - d * 0.9),
  };
}
