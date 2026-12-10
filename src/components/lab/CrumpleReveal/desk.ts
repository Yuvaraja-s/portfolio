import { rng } from "../shared/rng";

/**
 * Where n paper balls sit on a desk of w × h (centred on 0, 0): seeded, so the
 * same desk every visit, with centres at least minGap apart. Each ball takes
 * the first of many seeded candidates that keeps its distance (the farthest
 * one if none does).
 */
export function ballLayout(n: number, seed: number, area: { w: number; h: number }, minGap: number): { x: number; y: number }[] {
  const r = rng(seed);
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    let best = { x: 0, y: 0 };
    let bestGap = -1;
    for (let k = 0; k < 400; k++) {
      const c = { x: (r() - 0.5) * area.w, y: (r() - 0.5) * area.h };
      const gap = out.reduce((m, p) => Math.min(m, Math.hypot(p.x - c.x, p.y - c.y)), Infinity);
      if (gap > bestGap) {
        best = c;
        bestGap = gap;
      }
      if (gap >= minGap) break;
    }
    out.push(best);
  }
  return out;
}
