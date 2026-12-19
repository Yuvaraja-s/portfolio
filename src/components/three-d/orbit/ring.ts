/**
 * The orbit ring: card i sits at i·2π/count; the ring is turned by −angle,
 * so the front card is the one whose slot is at `angle`.
 */
export type Ring = { angle: number; vel: number; target: number | null; dragging: boolean };

const TAU = Math.PI * 2;
const DECAY = 3; // 1/s
const SNAP_BELOW = 0.6; // rad/s
const W = 9; // spring, critically damped

const step = (count: number) => TAU / count;

export function frontIndex(angle: number, count: number): number {
  const i = Math.round(angle / step(count)) % count;
  return (i + count) % count;
}

/** Drag by `dxPx` across a ring `widthPx` wide: a full width turns it half a revolution. */
export function dragRing(r: Ring, dxPx: number, widthPx: number): void {
  r.angle -= (dxPx / widthPx) * Math.PI;
  r.vel = 0;
  r.target = null;
}

/** Let go with the pointer's speed (px per ms); zero for a cancelled drag. */
export function releaseRing(r: Ring, pxPerMs: number, widthPx: number): void {
  r.dragging = false;
  r.vel = -((pxPerMs * 1000) / widthPx) * Math.PI;
  r.target = null;
}

/** Turn to card i the short way round. */
export function bringTo(r: Ring, i: number, count: number): void {
  const base = Math.round((r.target ?? r.angle) / step(count));
  let d = (((i - base) % count) + count) % count;
  if (d > count / 2) d -= count;
  r.target = (base + d) * step(count);
}

export function stepRing(r: Ring, count: number, dt: number): void {
  if (r.dragging) return;
  r.vel *= Math.exp(-DECAY * dt);
  if (r.target == null && Math.abs(r.vel) < SNAP_BELOW) r.target = Math.round(r.angle / step(count)) * step(count);
  if (r.target != null) {
    r.vel += (-W * W * (r.angle - r.target) - 2 * W * r.vel) * dt;
    if (Math.abs(r.angle - r.target) < 1e-4 && Math.abs(r.vel) < 1e-3) {
      r.angle = r.target;
      r.vel = 0;
      r.target = null;
    }
  }
  r.angle += r.vel * dt;
}

/** Arrows turn the ring a card; Enter asks to open the front card. */
export function ringKey(r: Ring, key: string, count: number): "open" | null {
  if (key === "Enter") return "open";
  const base = frontIndex(r.target ?? r.angle, count);
  if (key === "ArrowRight") bringTo(r, base + 1, count);
  else if (key === "ArrowLeft") bringTo(r, base - 1, count);
  return null;
}
