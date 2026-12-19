/** A grid of blocks, each a spring to its target height, tied to its four neighbours. */
export type Field = { cols: number; rows: number; h: Float32Array; v: Float32Array; target: Float32Array };

const K = 40;
const COUPLE = 18;
const DAMP = 4.5;
const SUB = 1 / 120;

export function createField(cols: number, rows: number): Field {
  const n = cols * rows;
  return { cols, rows, h: new Float32Array(n), v: new Float32Array(n), target: new Float32Array(n) };
}

/** Push the blocks around (col, row): full impulse at the centre, falling off to nothing past 2 cells. */
export function poke(f: Field, col: number, row: number, impulse: number): void {
  for (let r = Math.floor(row - 2); r <= Math.ceil(row + 2); r++) {
    for (let c = Math.floor(col - 2); c <= Math.ceil(col + 2); c++) {
      if (r < 0 || c < 0 || r >= f.rows || c >= f.cols) continue;
      const d = Math.hypot(c - col, r - row);
      if (d > 2) continue;
      f.v[r * f.cols + c] += impulse * (1 - d / 2.5);
    }
  }
}

export function stepField(f: Field, dt: number): void {
  const { cols, rows, h, v, target } = f;
  let left = Math.min(dt, 0.1);
  while (left > 1e-6) {
    const s = Math.min(SUB, left);
    left -= s;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        // Neighbours are tied by how far each is from its own rest height, so a
        // raised group stands still at rest while a swell still travels through it.
        // Edges reflect: a missing neighbour counts as the block itself.
        const di = h[i] - target[i];
        const d = (j: number) => h[j] - target[j];
        const lap = (c > 0 ? d(i - 1) : di) + (c < cols - 1 ? d(i + 1) : di) + (r > 0 ? d(i - cols) : di) + (r < rows - 1 ? d(i + cols) : di) - 4 * di;
        v[i] += (-K * di + COUPLE * lap - DAMP * v[i]) * s;
      }
    }
    for (let i = 0; i < h.length; i++) h[i] += v[i] * s;
  }
}

/** These cells rise to `height`; every other cell settles back to the floor. */
export function raise(f: Field, cells: number[], height = 1): void {
  f.target.fill(0);
  for (const i of cells) if (i >= 0 && i < f.target.length) f.target[i] = height;
}

/** `count` distinct cells, nearest the centre first, spiralling out. */
export function layerCells(count: number, cols: number, rows: number): number[] {
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
  const all = Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return { i, d: Math.hypot(c - cx, (r - cy) * 1.15), a: Math.atan2(r - cy, c - cx) };
  });
  all.sort((p, q) => p.d - q.d || p.a - q.a);
  return all.slice(0, Math.min(count, all.length)).map((p) => p.i);
}
