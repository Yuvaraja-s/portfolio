/**
 * The projects wall: screens on the inside of a cylinder round the camera,
 * which stands on its axis. Scrolling rolls the wall past; a click is
 * resolved here, in plain maths, because the page's copy sits over the canvas.
 *
 * Angles: θ = 0 is straight ahead (-z), positive to the right. Slot k is
 * column floor(k / rows), row k % rows (row 0 at the bottom).
 */

export const RADIUS = 9;
export const ARC = 1.9 * Math.PI;
export const ROWS = 3;
/** Screen size (16:9) and the distance between row centres. */
export const SCREEN_W = 3.6;
export const SCREEN_H = 2.025;
export const ROW_GAP = 2.5;
/** The studio camera: on the axis at the origin, looking down -z. */
export const CAM = { fov: (50 * Math.PI) / 180, aspect: 16 / 9 };
/** Horizontal view angle at CAM: the first columns fill it at roll 0. */
export const VIEW = 2 * Math.atan(Math.tan(CAM.fov / 2) * CAM.aspect);

export type Slot = { pos: [number, number, number]; rotY: number };

const columns = (n: number, rows: number) => Math.max(1, Math.ceil(n / rows));
const angleOf = (col: number, cols: number, arc: number) => -VIEW / 2 + ((col + 0.5) * arc) / cols;
const rowY = (row: number, rows: number) => (row - (rows - 1) / 2) * ROW_GAP;

export function wallLayout(n: number, rows = ROWS, radius = RADIUS, arc = ARC): Slot[] {
  const cols = columns(n, rows);
  return Array.from({ length: n }, (_, k) => {
    const a = angleOf(Math.floor(k / rows), cols, arc);
    return { pos: [radius * Math.sin(a), rowY(k % rows, rows), -radius * Math.cos(a)], rotY: -a };
  });
}

/** Screens on the wall: the projects repeated until there are at least 24. */
export const slotCount = (projects: number) => (projects >= 24 ? projects : Math.ceil(24 / projects) * projects);

/** The wall's turn for chapter progress 0..1: eased, 0 → ARC − VIEW, never backwards. */
export function rollAt(local: number): number {
  const t = Math.min(1, Math.max(0, local));
  return t * t * (3 - 2 * t) * (ARC - VIEW);
}

/** The slot under a pointer at NDC (ndcX, ndcY) with the wall turned by `roll`, or null. */
export function pick(ndcX: number, ndcY: number, roll: number, n: number, cam = CAM, rows = ROWS, radius = RADIUS, arc = ARC): number | null {
  const t = Math.tan(cam.fov / 2);
  const d = [ndcX * t * cam.aspect, ndcY * t, -1];
  const cols = columns(n, rows);
  const step = arc / cols;
  const phi = Math.atan2(d[0], -d[2]) + roll; // the wall's own angle under the pointer
  const near = Math.floor((phi + VIEW / 2) / step);
  for (const col of [near, near - 1, near + 1]) {
    if (col < 0 || col >= cols) continue;
    const a = angleOf(col, cols, arc) - roll; // where the column stands now
    const nx = Math.sin(a);
    const nz = -Math.cos(a);
    const dn = d[0] * nx + d[2] * nz;
    if (dn <= 1e-6) continue; // facing away
    const s = radius / dn;
    const hit = [d[0] * s, d[1] * s, d[2] * s];
    const u = hit[0] * Math.cos(a) + hit[2] * Math.sin(a);
    if (Math.abs(u) > SCREEN_W / 2) continue;
    for (let row = 0; row < rows; row++) {
      const k = col * rows + row;
      if (k < n && Math.abs(hit[1] - rowY(row, rows)) <= SCREEN_H / 2) return k;
    }
  }
  return null;
}
