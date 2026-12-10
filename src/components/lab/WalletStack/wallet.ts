export type PassPlace = { y: number; scale: number; z: number };

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * Where each pass sits. With none raised, each shows one header strip below the
 * last. With one raised, it sits on top and the others tuck under its detail
 * sheet in their original order, each a little lower and smaller.
 */
export function walletLayout(n: number, active: number | null, o: { strip: number; sheet: number }): PassPlace[] {
  if (active === null) return Array.from({ length: n }, (_, i) => ({ y: i * o.strip, scale: 1, z: i }));
  let k = 0;
  return Array.from({ length: n }, (_, i) => {
    if (i === active) return { y: 0, scale: 1, z: n };
    const place = { y: o.sheet + 8 * k, scale: round(1 - 0.04 * (k + 1)), z: n - 1 - k };
    k++;
    return place;
  });
}
