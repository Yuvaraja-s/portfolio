/** Skills: the bust's turn through the chapter, and which skill group is up. Pure, entry-safe. */

const TAU = Math.PI * 2;

/** local 0..1 → yaw 0..2π (eased in and out) and the group shown, stepping at equal turns. */
export function orbitAt(local: number, groups: number): { yaw: number; key: number } {
  const t = Math.min(1, Math.max(0, local));
  const yaw = t * t * (3 - 2 * t) * TAU;
  return { yaw, key: Math.min(groups - 1, Math.floor((yaw / TAU) * groups)) };
}
