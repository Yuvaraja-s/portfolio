/** How many perforation holes a pull has torn: one per `pitch` px of pull, clamped to 0…holes. */
export function holesTorn(pull: number, pitch: number, holes: number): number {
  return Math.min(holes, Math.max(0, Math.floor(pull / pitch)));
}

/** A fixed, repeatable jitter in 0…1 for point k (the paper always tears the same way). */
const jitter = (k: number) => {
  const v = Math.sin(k * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

const r1 = (v: number) => Math.round(v * 10) / 10;

/**
 * The stub's left edge, top to bottom: ragged fibres between the torn holes
 * (two jittered points per gap, up to 3.5 px off the line), straight below.
 */
export function tornEdgePath(torn: number, holes: number, pitch: number, height: number): string {
  const n = Math.min(holes, Math.max(0, torn));
  let d = "M0 0";
  for (let i = 0; i < n; i++) {
    const y = i * pitch;
    d += ` L${r1(0.5 + jitter(i * 2 + 1) * 3)} ${r1(y + pitch * 0.35)}`;
    d += ` L${r1(0.5 + jitter(i * 2 + 2) * 3)} ${r1(y + pitch * 0.7)}`;
    d += ` L0 ${r1(y + pitch)}`;
  }
  return `${d} L0 ${height}`;
}
