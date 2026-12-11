import { useEffect, useState } from "react";
import { intro } from "../../lib/intro";
import { world } from "../../lib/world";
import { INTRO_SPAN } from "../../worlds/city/beats";
import { nextCue, type Cue } from "./awakening";

const ALL = 5;

/**
 * Chapter 01's copy cues: how many beats the intro has reached, and whether
 * the reader skipped it (scrolled or jumped away, or arrived mid-page) so the
 * rest should appear without its entrance. Without the city (no WebGL, a
 * still backdrop) a plain clock stands in for the intro after entering.
 */
export function useAwakening(): Cue {
  const [cue, setCue] = useState<Cue>({ reached: 0, instant: false });
  useEffect(() => {
    let raf = 0;
    let clock0 = 0;
    let last: Cue = { reached: 0, instant: false };
    const tick = (t: number) => {
      let p = world.intro;
      if (!world.scene) {
        if (intro.hasEntered()) clock0 ||= t;
        p = clock0 ? Math.min(1, (t - clock0) / (INTRO_SPAN * 1000)) : 0;
      }
      const next = nextCue(last, p, world.station);
      if (next.reached !== last.reached || next.instant !== last.instant) setCue(next);
      last = next;
      if (last.reached < ALL) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return cue;
}
