/** One layer of a progressive blur: how much it blurs, and the slice of the height (0–1) its mask covers. */
export type BlurLayer = { blur: number; from: number; to: number };

/**
 * Layers for a progressive blur: each doubles the last up to `max` px, and
 * each mask band reaches into the next one so the steps melt together.
 */
export function blurStack(steps: number, max: number): BlurLayer[] {
  return Array.from({ length: steps }, (_, i) => ({
    blur: max / 2 ** (steps - 1 - i),
    from: i / steps,
    to: Math.min(1, (i + 2) / steps),
  }));
}
