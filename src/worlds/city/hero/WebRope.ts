type V3 = [number, number, number];

/** Constraint passes per step: enough for a 16-point web to hold its length within a couple of percent. */
const PASSES = 8;
/** Velocity kept per step (air drag). */
const DAMPING = 0.985;

/**
 * A web line as a verlet rope: `n` points, `length` metres, either end
 * pinnable (null frees it). Gravity pulls the free points; distance
 * constraints keep each segment at length / (n − 1). The first pin lays the
 * rope out straight from `a` (to `b`, or straight down).
 */
export class WebRope {
  readonly points: Float32Array;
  private readonly prev: Float32Array;
  private readonly rest: number;
  private a: V3 | null = null;
  private b: V3 | null = null;
  private laid = false;

  constructor(private readonly n: number, length: number) {
    this.points = new Float32Array(n * 3);
    this.prev = new Float32Array(n * 3);
    this.rest = length / (n - 1);
  }

  pin(a: V3 | null, b: V3 | null): void {
    this.a = a ? [a[0], a[1], a[2]] : null;
    this.b = b ? [b[0], b[1], b[2]] : null;
    if (!this.laid && (a || b)) {
      const from = a ?? b!;
      const to = a && b ? b : [from[0], from[1] - this.rest * (this.n - 1), from[2]];
      for (let i = 0; i < this.n; i++) {
        const u = i / (this.n - 1), k = (a ? i : this.n - 1 - i) * 3;
        for (let c = 0; c < 3; c++) this.points[k + c] = this.prev[k + c] = from[c] + (to[c] - from[c]) * u;
      }
      this.laid = true;
    }
    this.fix();
  }

  step(dt: number, gravity = 9.8): void {
    const p = this.points, q = this.prev, g = -gravity * dt * dt;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3;
      for (let c = 0; c < 3; c++) {
        const v = (p[k + c] - q[k + c]) * DAMPING;
        q[k + c] = p[k + c];
        p[k + c] += v + (c === 1 ? g : 0);
      }
    }
    this.fix();
    const last = this.n - 1;
    for (let pass = 0; pass < PASSES; pass++) {
      // Each pass sweeps there and back so neither end drags the error to the other.
      for (let s = 0; s < last * 2; s++) {
        const i = s < last ? s : last * 2 - 1 - s;
        const wa = i === 0 && this.a ? 0 : 1, wb = i + 1 === last && this.b ? 0 : 1;
        if (wa + wb === 0) continue;
        const k = i * 3, j = k + 3;
        const dx = p[j] - p[k], dy = p[j + 1] - p[k + 1], dz = p[j + 2] - p[k + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-9;
        const f = (d - this.rest) / d / (wa + wb);
        p[k] += dx * f * wa; p[k + 1] += dy * f * wa; p[k + 2] += dz * f * wa;
        p[j] -= dx * f * wb; p[j + 1] -= dy * f * wb; p[j + 2] -= dz * f * wb;
      }
    }
    this.fix();
  }

  /** Puts the pinned ends exactly on their pins. */
  private fix() {
    const p = this.points, q = this.prev, e = (this.n - 1) * 3;
    if (this.a) for (let c = 0; c < 3; c++) p[c] = q[c] = this.a[c];
    if (this.b) for (let c = 0; c < 3; c++) p[e + c] = q[e + c] = this.b[c];
  }
}
