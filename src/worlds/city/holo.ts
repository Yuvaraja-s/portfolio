export type HoloPanel = { x: number; y: number; z: number; yaw: number };

const DEG = Math.PI / 180;

/**
 * The lab's holo panels: n of them on an arc of the given radius round the
 * centre, on the -z side, spread evenly and symmetrically about the -z axis
 * (28° apart, the whole arc between 70° and 150°), each turned (about y) so
 * that a plane facing +z faces the centre. Heights are left to the caller.
 */
export function holoLayout(n: number, radius: number): HoloPanel[] {
  if (n <= 0) return [];
  const span = n > 1 ? Math.min(150, Math.max(70, (n - 1) * 28)) * DEG : 0;
  return Array.from({ length: n }, (_, i) => {
    const a = n > 1 ? -span / 2 + (span * i) / (n - 1) : 0;
    return { x: radius * Math.sin(a), y: 0, z: -radius * Math.cos(a), yaw: -a };
  });
}
