import { rng } from "../../components/lab/shared/rng";
import { ROOF_SIZE, ROOF_Y, sampleCamera } from "./choreography";

/** A tower's footprint centre (x, z), size (w along x, d along z), height and façade style (0–2). */
export type Tower = { x: number; z: number; w: number; d: number; h: number; style: number };
type Layout = { radius: number; count: number; block: number; street: number };

/** The city's layout seed. */
export const CITY_SEED = 7;

/** The city's grid: blocks centred on multiples of `block`, streets centred between them. */
export const CITY = { radius: 560, block: 60, street: 14 } as const;

/** The hero's roof: always tower 0, on the origin. */
export const HERO_ROOF: Tower = { x: 0, z: 0, w: ROOF_SIZE, d: ROOF_SIZE, h: ROOF_Y, style: 0 };

/** Street centrelines inside the city radius (x = const runs along z, z = const along x). */
export const AVENUES: { x?: number; z?: number }[] = (() => {
  const out: { x?: number; z?: number }[] = [];
  const n = Math.ceil(CITY.radius / CITY.block);
  for (let k = -n; k < n; k++) {
    const c = (k + 0.5) * CITY.block;
    if (Math.abs(c) < CITY.radius) out.push({ x: c }, { z: c });
  }
  return out;
})();

/** Gap between towers sharing a block. */
const ALLEY = 3;
/** Clearance kept round the city camera's path (metres). */
const CLEAR = 4;

let cameraPath: [number, number, number][] | null = null;
/** City-set camera positions along the whole choreography (computed once). */
export function cityCamera() {
  return (cameraPath ??= sampleCamera(0.02).filter((s) => s.set === 0).map((s) => s.pos));
}

/**
 * A seeded city: 1–4 towers per block, tallest along the midtown band
 * (|x| small), none on a street, none overlapping, the hero's roof first,
 * and every tower kept clear of the camera's path (lowered under it, or
 * left out when that would make it shorter than 20 m). When there are more
 * lots than `count`, the ones nearest the hero's roof are kept.
 */
export function layoutSkyline(seed: number, o: Layout): Tower[] {
  const r = rng(seed);
  const lots: Tower[] = [];
  const buildable = o.block - o.street;
  const n = Math.ceil(o.radius / o.block);
  for (let bx = -n; bx <= n; bx++)
    for (let bz = -n; bz <= n; bz++) {
      const cx = bx * o.block, cz = bz * o.block;
      if (Math.hypot(cx, cz) > o.radius) continue;
      if (bx === 0 && bz === 0) continue; // the hero's block holds only the hero's roof
      // Split the block into 1, 2 or 4 lots.
      const k = r();
      const split = k < 0.25 ? [1, 1] : k < 0.6 ? (r() < 0.5 ? [2, 1] : [1, 2]) : [2, 2];
      const lw = (buildable - ALLEY * (split[0] - 1)) / split[0];
      const ld = (buildable - ALLEY * (split[1] - 1)) / split[1];
      for (let i = 0; i < split[0]; i++)
        for (let j = 0; j < split[1]; j++) {
          const inset = () => 0.5 + r() * 2.5;
          const l = inset(), rr = inset(), f = inset(), b = inset();
          const x0 = cx - buildable / 2 + i * (lw + ALLEY) + l;
          const x1 = cx - buildable / 2 + i * (lw + ALLEY) + lw - rr;
          const z0 = cz - buildable / 2 + j * (ld + ALLEY) + f;
          const z1 = cz - buildable / 2 + j * (ld + ALLEY) + ld - b;
          const w = x1 - x0, d = z1 - z0;
          if (w < 8 || d < 8) continue;
          const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
          const mid = Math.exp(-((x / (o.radius * 0.38)) ** 2)); // the midtown band
          // Lower blocks right round the hero's roof keep it a lookout over the skyline, not a pit.
          const open = Math.min(1, Math.max(0, (Math.hypot(x, z) - 60) / 200));
          const h = 20 + 200 * (0.2 + 0.8 * mid) * (0.45 + 0.55 * r()) * (0.3 + 0.7 * open);
          lots.push({ x, z, w, d, h: Math.min(220, Math.max(20, h)), style: Math.floor(r() * 3) });
        }
    }

  // Keep the camera's path clear: lower a tower under it, or drop it.
  const cam = cityCamera();
  const clear: Tower[] = [];
  for (const t of lots) {
    let top = t.h;
    for (const [x, y, z] of cam)
      if (Math.abs(x - t.x) < t.w / 2 + CLEAR && Math.abs(z - t.z) < t.d / 2 + CLEAR && y - CLEAR < top) top = y - CLEAR;
    if (top >= 20) clear.push(top === t.h ? t : { ...t, h: top });
  }

  clear.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return [HERO_ROOF, ...clear.slice(0, Math.max(0, o.count - 1))];
}
