import type { Project } from "../../data/resume";

type V3 = [number, number, number];

/** Centre of chapter 04's sky, far below the city (the choreography cuts here through the portal). */
export const MULTIVERSE_ORIGIN: V3 = [0, -400, 0];

export type ProjectWorld = { pos: V3; shape: "tower" | "ring" | "shard" | "orbit"; color: string };

const SHAPES: ProjectWorld["shape"][] = ["tower", "ring", "shard", "orbit"];
/** How far apart the structures sit down the corridor, and to each side of it. */
const STEP = 15;
const SIDE = 11;
const FIRST = 8;

/** A small, stable hash of a string (FNV-1a), 0..2^32. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Project i's floating structure, relative to MULTIVERSE_ORIGIN: the
 * structures alternate sides of a corridor that runs away from the hero
 * (down -z), each nudged by a hash of the project so the row is not a grid.
 * Its colour is the project's accent; its shape follows from the accent too.
 */
export function worldFor(project: Project, i: number): ProjectWorld {
  const h = hash(project.key + project.accent);
  const side = i % 2 ? 1 : -1;
  const dx = ((h & 0xff) / 255 - 0.5) * 4; // ±2 m
  const dy = (((h >>> 8) & 0xff) / 255 - 0.5) * 5; // ±2.5 m
  return {
    pos: [side * (SIDE + dx), 2 + dy, -FIRST - i * STEP],
    shape: SHAPES[(i + hash(project.accent)) % SHAPES.length],
    color: project.accent,
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const abs = (p: V3): V3 => [p[0] + MULTIVERSE_ORIGIN[0], p[1] + MULTIVERSE_ORIGIN[1], p[2] + MULTIVERSE_ORIGIN[2]];

/**
 * The camera on one structure: from near the corridor's middle, 17 m in
 * front of it and a little above. A lean (0..1) aims left of it, so on a
 * wide screen it sits right of centre, clear of the list's copy.
 */
function viewOf(w: ProjectWorld, lean: number): { pos: V3; target: V3 } {
  const at = abs(w.pos);
  return { pos: [at[0] * 0.3 - 1.5 * lean, at[1] + 3.5, at[2] + 17], target: [at[0] - 6 * lean, at[1] + 1, at[2]] };
}

/** The wide shot past the last structure: high above the corridor's mouth, looking down its length. */
function overview(worlds: ProjectWorld[], lean: number): { pos: V3; target: V3 } {
  const far = worlds.length ? worlds[worlds.length - 1].pos[2] : 0;
  return { pos: abs([0, 30, 24]), target: abs([-6 * lean, 0, far * 0.55]) };
}

/**
 * Where the camera is at focus f (the reader's place in the project list):
 * on structure i at a whole f, flying between i and i + 1 in between, and
 * pulled up to the overview at f = worlds.length. `lean` as for viewOf.
 */
export function visitView(f: number, worlds: ProjectWorld[], lean = 0): { pos: V3; target: V3 } {
  const n = worlds.length;
  const views = [...worlds.map((w) => viewOf(w, lean)), overview(worlds, lean)];
  const x = Math.min(n, Math.max(0, f));
  const i = Math.min(n - 1, Math.floor(x));
  if (i < 0) return views[0];
  const t = smooth(0, 1, x - i);
  return { pos: lerp3(views[i].pos, views[i + 1].pos, t), target: lerp3(views[i].target, views[i + 1].target, t) };
}

/**
 * How much the visit takes over from the choreography's own camera, by
 * station: none outside the multiverse (4.85 to 5.4), all of it while
 * chapter 04 holds the screen, easing in after the portal and out over the
 * long pull back to the exit.
 */
export function visitWeight(station: number): number {
  if (station < 4.85 || station >= 5.4) return 0;
  return smooth(4.88, 4.98, station) * (1 - smooth(5.02, 5.36, station));
}

/**
 * The reader's place in a list, from its rows (viewport tops and heights)
 * and the probe line: the row whose centre is at the probe, fractional
 * between two, 0 above the list and running on to rows.length (the
 * overview) over a row and a half past the last centre.
 */
export function listFocus(rows: { top: number; height: number }[], probe: number): number {
  const n = rows.length;
  if (!n) return 0;
  const c = rows.map((r) => r.top + r.height / 2);
  if (probe <= c[0]) return 0;
  for (let i = 0; i < n - 1; i++) if (probe < c[i + 1]) return i + (probe - c[i]) / (c[i + 1] - c[i]);
  const run = rows[n - 1].height * 1.5;
  return Math.min(n, n - 1 + (probe - c[n - 1]) / run);
}

/**
 * A list focus (in rows, from listFocus) as a focus in the projects: rows
 * show the projects at `shown` (indices into all `total` of them, filtered
 * or not); between two rows it runs between their projects, and from the
 * last row on to `total`, the overview.
 */
export function focusInProjects(f: number, shown: number[], total: number): number {
  const n = shown.length;
  if (!n) return total;
  const x = Math.min(n, Math.max(0, f));
  const i = Math.floor(x);
  const from = shown[Math.min(i, n - 1)];
  const to = i + 1 < n ? shown[i + 1] : total;
  return i >= n ? total : from + (x - i) * (to - from);
}
