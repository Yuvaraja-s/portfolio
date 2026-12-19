export type Vec3 = [number, number, number];

/** A hanging chain of `n` nodes, `seg` apart. Node 0 is the anchor; `held` pins the far end. */
export type Strap = { n: number; seg: number; p: Float32Array; prev: Float32Array; held: Vec3 | null };

const G = -9.8;
const DAMP = 0.985; // per 1/60 s
const ITER = 12;

export function createStrap(n: number, length: number, anchor: Vec3): Strap {
  const seg = length / (n - 1);
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p[i * 3] = anchor[0];
    p[i * 3 + 1] = anchor[1] - i * seg;
    p[i * 3 + 2] = anchor[2];
  }
  return { n, seg, p, prev: p.slice(), held: null };
}

/** One Verlet step, then the length constraints, with the anchor (and a held end) pinned. */
export function stepStrap(s: Strap, anchor: Vec3, dt: number): void {
  const { n, p, prev } = s;
  const damp = Math.pow(DAMP, dt * 60);
  for (let i = 1; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const j = i * 3 + k;
      const v = (p[j] - prev[j]) * damp;
      prev[j] = p[j];
      p[j] += v + (k === 1 ? G * dt * dt : 0);
    }
  }
  const last = (n - 1) * 3;
  for (let it = 0; it < ITER; it++) {
    p[0] = prev[0] = anchor[0];
    p[1] = prev[1] = anchor[1];
    p[2] = prev[2] = anchor[2];
    if (s.held) {
      p[last] = s.held[0];
      p[last + 1] = s.held[1];
      p[last + 2] = s.held[2];
    }
    for (let i = 0; i < n - 1; i++) {
      const a = i * 3, b = a + 3;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      const diff = (d - s.seg) / d;
      // The anchor and a held end do not move; everything else meets halfway.
      const wa = i === 0 ? 0 : 1;
      const wb = i + 1 === n - 1 && s.held ? 0 : 1;
      const w = wa + wb;
      if (!w) continue;
      p[a] += (dx * diff * wa) / w; p[a + 1] += (dy * diff * wa) / w; p[a + 2] += (dz * diff * wa) / w;
      p[b] -= (dx * diff * wb) / w; p[b + 1] -= (dy * diff * wb) / w; p[b + 2] -= (dz * diff * wb) / w;
    }
  }
  // Free end: one last pass down the chain makes every segment its true length.
  if (!s.held) {
    for (let i = 0; i < n - 1; i++) {
      const a = i * 3, b = a + 3;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const k = s.seg / (Math.hypot(dx, dy, dz) || 1e-6);
      p[b] = p[a] + dx * k; p[b + 1] = p[a + 1] + dy * k; p[b + 2] = p[a + 2] + dz * k;
    }
  }
}

export function end(s: Strap): Vec3 {
  const j = (s.n - 1) * 3;
  return [s.p[j], s.p[j + 1], s.p[j + 2]];
}

/** The pass's turn about its strap: `angle` 0 shows the front, π the back. */
export type Spin = { angle: number; vel: number; target?: number | null };

const SPRING = 30;

/** A sideways flick (px per ms) sets it spinning. */
export function flickSpin(s: Spin, pxPerMs: number): void {
  s.vel += pxPerMs * 0.02 * 1000;
  s.target = null;
}

/** Turn over to the other face. */
export function flipSpin(s: Spin): void {
  s.target = Math.round(s.angle / Math.PI) * Math.PI + Math.PI;
}

export function stepSpin(s: Spin, dt: number): void {
  s.vel *= Math.exp(-1.6 * dt);
  if (s.target != null || Math.abs(s.vel) < 2) {
    const to = s.target ?? Math.round(s.angle / Math.PI) * Math.PI;
    // Critically damped, so it lands on a face without wobbling past it.
    const w = Math.sqrt(SPRING);
    s.vel += (-SPRING * (s.angle - to) - 2 * w * s.vel) * dt;
    if (s.target != null && Math.abs(s.angle - to) < 1e-3 && Math.abs(s.vel) < 1e-2) s.target = null;
  }
  s.angle += s.vel * dt;
}

export function face(s: Spin): 0 | 1 {
  return (Math.abs(Math.round(s.angle / Math.PI)) % 2) as 0 | 1;
}
