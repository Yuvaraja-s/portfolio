import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

type Props = {
  /** Lowest pixel ratio to fall back to. */
  min: number;
  /** Highest pixel ratio to climb back to (the Canvas's own cap). */
  max: number;
};

const WINDOW = 1.5; // seconds of frames per sample
const STEP = 0.25;

/**
 * Keeps a canvas smooth on whatever device it lands on. It samples the frame
 * rate and lowers the render resolution a step when frames run slow, then
 * raises it again after a long smooth stretch. After two drops it stops
 * climbing, so a borderline device settles instead of resizing back and forth.
 */
export default function AdaptiveQuality({ min, max }: Props) {
  const setDpr = useThree((s) => s.setDpr);
  const s = useRef({ time: 0, frames: 0, slow: 0, fast: 0, drops: 0 });

  useFrame((state, delta) => {
    const m = s.current;
    // A hidden tab or a hitch is not a frame-rate reading.
    if (delta > 0.25) return;
    m.time += delta;
    m.frames++;
    if (m.time < WINDOW) return;

    const fps = m.frames / m.time;
    m.time = 0;
    m.frames = 0;
    const dpr = state.viewport.dpr;

    if (fps < 45) {
      m.fast = 0;
      if (++m.slow >= 2 && dpr > min) {
        setDpr(Math.max(min, dpr - STEP));
        m.slow = 0;
        m.drops++;
      }
    } else if (fps > 57) {
      m.slow = 0;
      if (++m.fast >= 4 && dpr < max && m.drops < 2) {
        setDpr(Math.min(max, dpr + STEP));
        m.fast = 0;
      }
    } else {
      m.slow = 0;
      m.fast = 0;
    }
  });

  return null;
}
