/** Dots of a word: position, velocity and home, in flat typed arrays. */
export type Dots = { x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array; hx: Float32Array; hy: Float32Array };

const K = 90; // spring stiffness towards home
const C = 9; // damping: under-damped, so dots wobble home
const PUSH = 6000; // pointer push at its centre

export function makeDots(homes: { x: number; y: number }[]): Dots {
  const n = homes.length;
  const d: Dots = {
    x: new Float32Array(n), y: new Float32Array(n),
    vx: new Float32Array(n), vy: new Float32Array(n),
    hx: new Float32Array(n), hy: new Float32Array(n),
  };
  homes.forEach((h, i) => {
    d.x[i] = d.hx[i] = h.x;
    d.y[i] = d.hy[i] = h.y;
  });
  return d;
}

/** Every dot back on its home, at rest: the still word (reduced motion). */
export function homeDots(d: Dots): void {
  d.x.set(d.hx);
  d.y.set(d.hy);
  d.vx.fill(0);
  d.vy.fill(0);
}

/**
 * Every dot lifted above its home and falling, a little off its own column:
 * the springs then pull them down into the word, like rain forming letters.
 * `h` is the box height; dots start 0.4–1.6 h above home.
 */
export function rainDots(d: Dots, h: number, rand: () => number = Math.random): void {
  for (let i = 0; i < d.x.length; i++) {
    d.x[i] = d.hx[i] + (rand() - 0.5) * 8;
    d.y[i] = d.hy[i] - h * (0.4 + rand() * 1.2);
    d.vx[i] = 0;
    d.vy[i] = 300 + rand() * 500;
  }
}

/** One semi-implicit Euler step: a spring home, damping, and a radial push inside the pointer's radius. */
export function stepDots(d: Dots, pointer: { x: number; y: number; r: number; active: boolean }, dt: number): void {
  const n = d.x.length;
  const r2 = pointer.r * pointer.r;
  for (let i = 0; i < n; i++) {
    let ax = -K * (d.x[i] - d.hx[i]) - C * d.vx[i];
    let ay = -K * (d.y[i] - d.hy[i]) - C * d.vy[i];
    if (pointer.active) {
      const dx = d.x[i] - pointer.x, dy = d.y[i] - pointer.y;
      const q = dx * dx + dy * dy;
      if (q < r2 && q > 1e-6) {
        const dist = Math.sqrt(q);
        const f = (PUSH * (1 - dist / pointer.r)) / dist;
        ax += dx * f;
        ay += dy * f;
      }
    }
    d.vx[i] += ax * dt;
    d.vy[i] += ay * dt;
    d.x[i] += d.vx[i] * dt;
    d.y[i] += d.vy[i] * dt;
  }
}

export function dotBudget(isMobile: boolean): number {
  return isMobile ? 2000 : 5000;
}
