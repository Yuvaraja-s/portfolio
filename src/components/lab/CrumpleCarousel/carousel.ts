/** How crumpled a poster is at offset items from the centre: flat within 0.35, a ball from 2.2 out (smoothstep). */
export function crumpleForOffset(offset: number): number {
  const t = Math.min(1, Math.max(0, (Math.abs(offset) - 0.35) / (2.2 - 0.35)));
  return t * t * (3 - 2 * t);
}
