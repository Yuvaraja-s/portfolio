/** A keycap's travel: 0 at rest, negative when pressed down. */
export type Key = { press: number; vel: number };

export function pressKey(k: Key): void {
  k.vel = -8;
}

export function stepKey(k: Key, dt: number): void {
  k.vel += (-220 * k.press - 22 * k.vel) * dt;
  k.press += k.vel * dt;
}

const MAX_TILT = 0.45;
const clamp = (x: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, x)) + 0;

/** The key turns its face toward the pointer (radians, each axis held within ±0.45). */
export function tilt(px: number, py: number, rect: { x: number; y: number; w: number; h: number }): { rx: number; ry: number } {
  const nx = (px - (rect.x + rect.w / 2)) / (rect.w / 2);
  const ny = (py - (rect.y + rect.h / 2)) / (rect.h / 2);
  return { rx: clamp(ny * MAX_TILT), ry: clamp(nx * MAX_TILT) };
}

/** Arrow keys step through the layers, wrapping round. */
export function layerKey(i: number, key: string, count: number): number {
  if (key === "ArrowRight") return (i + 1) % count;
  if (key === "ArrowLeft") return (i - 1 + count) % count;
  return i;
}

/** A pressed key holds its layer until the scroll moves on to another. */
export function activeLayer(scrollLayer: number, pressed: { layer: number; at: number } | null): number {
  return pressed && pressed.at === scrollLayer ? pressed.layer : scrollLayer;
}

/** How far the bust has handed the stage over to the keys (0 → 1). */
export function bustOut(local: number): number {
  const t = Math.max(0, Math.min(1, (local - 0.12) / 0.1));
  return t * t * (3 - 2 * t);
}
