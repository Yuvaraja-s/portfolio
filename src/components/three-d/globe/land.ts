const D = Math.PI / 180;

/** Where the owner is: the globe turns home to here. */
export const COIMBATORE = { lat: 11.0168, lon: 76.9558 };

/** Reads the 1-bit land mask (row 0 = north, column 0 = −180°, MSB first). */
export function decodeMask(bytes: Uint8Array, w: number, h: number): (lat: number, lon: number) => boolean {
  return (lat, lon) => {
    const row = Math.min(h - 1, Math.max(0, Math.floor(((90 - lat) / 180) * h)));
    const col = Math.min(w - 1, Math.max(0, Math.floor(((lon + 180) / 360) * w)));
    const i = row * w + col;
    return ((bytes[i >> 3] >> (7 - (i & 7))) & 1) === 1;
  };
}

/** Degrees in; y up, longitude 0 facing +z. */
export function latLonToVec3(lat: number, lon: number, r: number): [number, number, number] {
  const p = lat * D, l = lon * D;
  return [r * Math.cos(p) * Math.sin(l), r * Math.sin(p), r * Math.cos(p) * Math.cos(l)];
}

/** `count` land points, uniform over the sphere's area. */
export function landPoints(isLand: (lat: number, lon: number) => boolean, count: number, rand: () => number): [number, number][] {
  const out: [number, number][] = [];
  for (let guard = 0; out.length < count && guard < count * 200; guard++) {
    const lat = Math.asin(2 * rand() - 1) / D;
    const lon = rand() * 360 - 180;
    if (isLand(lat, lon)) out.push([lat, lon]);
  }
  return out;
}

/** Euler angles (order "XYZ", z = 0) that bring this point round to face +z. */
export function facingRotation(lat: number, lon: number): { x: number; y: number } {
  return { x: lat * D, y: -lon * D };
}

/** Spin left over after a release, `dt` seconds later. */
export function decaySpin(v: number, dt: number): number {
  return v * Math.exp(-2.5 * dt);
}
