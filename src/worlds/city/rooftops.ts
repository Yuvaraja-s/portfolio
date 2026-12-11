import { rng } from "../../components/lab/shared/rng";
import { cityCamera, HERO_ROOF, type Tower } from "./skyline";

export type PropKind = "tank" | "antenna" | "aircon" | "duct" | "lamp" | "fence";
/** A prop on a roof: world x/z of its centre, rotation in quarter turns (radians), uniform scale. */
export type RoofProp = { kind: PropKind; x: number; z: number; rot: number; s: number };

/** Height of each prop above its roof (metres), at scale 1. */
export const PROP_HEIGHT: Record<PropKind, number> = { tank: 7.2, antenna: 9, aircon: 1, duct: 1, lamp: 3, fence: 2.6 };
/** Half-extents in the prop's own frame (x along its length, z across), at scale 1. */
const HALF: Record<PropKind, [number, number]> = { tank: [2.3, 2.3], antenna: [0.6, 0.6], aircon: [1, 0.3], duct: [3.4, 0.95], lamp: [0.4, 0.4], fence: [4.1, 1.1] };

/** World-axis half-extents of a prop (rotations are quarter turns). */
export function extents(p: RoofProp): [number, number] {
  const [a, b] = HALF[p.kind];
  const odd = Math.round(p.rot / (Math.PI / 2)) % 2 !== 0;
  return odd ? [b * p.s, a * p.s] : [a * p.s, b * p.s];
}

const Q = Math.PI / 2;
/**
 * The hero's roof, placed by hand round the camera's moves: the tall pieces
 * (tank, antenna) sit where the intro orbit and chapter 05 never go (the −x
 * side), the low ones anywhere; the centre stays clear for landing.
 */
const HERO_PROPS: RoofProp[] = [
  { kind: "tank", x: -8.6, z: -8.6, rot: 0, s: 1 },
  { kind: "antenna", x: -10.8, z: 0.5, rot: 0, s: 1 },
  { kind: "aircon", x: 7.5, z: -10.6, rot: 0, s: 1 },
  { kind: "aircon", x: 10.6, z: -6.5, rot: Q, s: 1 },
  { kind: "duct", x: -11, z: 6.5, rot: Q, s: 1 },
  { kind: "lamp", x: 11, z: 11, rot: 0, s: 1 },
  { kind: "lamp", x: 11.2, z: -11.2, rot: 0, s: 1 },
  { kind: "fence", x: 0, z: -10.8, rot: 0, s: 1 },
];

const fits = (roof: Tower, p: RoofProp, placed: RoofProp[]) => {
  const [hx, hz] = extents(p);
  if (Math.abs(p.x - roof.x) + hx > roof.w / 2 - 1 || Math.abs(p.z - roof.z) + hz > roof.d / 2 - 1) return false;
  // The landing pad: 3 m round the roof centre.
  const px = Math.max(0, Math.abs(p.x - roof.x) - hx), pz = Math.max(0, Math.abs(p.z - roof.z) - hz);
  if (Math.hypot(px, pz) < 3) return false;
  return placed.every((o) => {
    const [ox, oz] = extents(o);
    return Math.abs(p.x - o.x) >= hx + ox + 0.4 || Math.abs(p.z - o.z) >= hz + oz + 0.4;
  });
};

/** Props for one roof: the hero's hand-placed set, else a seeded scatter of the cheaper pieces. */
export function rooftopProps(roof: Tower, seed: number): RoofProp[] {
  if (roof === HERO_ROOF || (roof.x === HERO_ROOF.x && roof.z === HERO_ROOF.z && roof.h === HERO_ROOF.h)) return HERO_PROPS.map((p) => ({ ...p }));
  const r = rng(seed * 7919 + 13);
  const want: PropKind[] = [];
  if (roof.w >= 10 && roof.d >= 10 && r() < 0.35) want.push("tank");
  if (r() < 0.3) want.push("antenna");
  if (Math.max(roof.w, roof.d) >= 12 && r() < 0.25) want.push("duct");
  for (let n = Math.floor(r() * 4); n > 0; n--) want.push("aircon");
  if (r() < 0.15) want.push("lamp");
  const placed: RoofProp[] = [];
  for (const kind of want)
    for (let tries = 0; tries < 16; tries++) {
      const p: RoofProp = {
        kind,
        x: roof.x + (r() - 0.5) * roof.w,
        z: roof.z + (r() - 0.5) * roof.d,
        rot: Math.floor(r() * 4) * Q,
        s: kind === "tank" ? 0.8 + r() * 0.35 : 1,
      };
      if (fits(roof, p, placed)) {
        placed.push(p);
        break;
      }
    }
  return placed;
}

/**
 * Props for the `limit` roofs nearest the hero (the towers come nearest
 * first), minus any that would stand in the camera's way: a prop is kept
 * only if no city camera position within 1.5 m of it (plan view) is lower
 * than 1 m above its top.
 */
export function cityRoofProps(towers: Tower[], limit: number): { roof: Tower; prop: RoofProp }[] {
  const cam = cityCamera();
  const out: { roof: Tower; prop: RoofProp }[] = [];
  towers.slice(0, limit).forEach((roof, i) => {
    for (const prop of rooftopProps(roof, i)) {
      const [hx, hz] = extents(prop);
      const top = roof.h + PROP_HEIGHT[prop.kind] * prop.s;
      const blocks = cam.some(([x, y, z]) => Math.abs(x - prop.x) < hx + 1.5 && Math.abs(z - prop.z) < hz + 1.5 && y < top + 1);
      if (!blocks) out.push({ roof, prop });
    }
  });
  return out;
}
