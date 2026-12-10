export type Segment = { from: number; to: number; kind: "tunnel" | "river" };

/**
 * An overnight run, Coimbatore to Chennai Central. Stations are the only text
 * shown; the tunnels and rivers are unlabelled scenery for the window.
 */
export const ROUTE: { stations: { name: string; at: number }[]; segments: Segment[] } = {
  stations: [
    { name: "Coimbatore", at: 0 },
    { name: "Tiruppur", at: 0.1 },
    { name: "Erode", at: 0.22 },
    { name: "Salem", at: 0.38 },
    { name: "Jolarpettai", at: 0.6 },
    { name: "Katpadi", at: 0.74 },
    { name: "Arakkonam", at: 0.87 },
    { name: "Chennai Central", at: 1 },
  ],
  segments: [
    { from: 0.24, to: 0.28, kind: "river" },
    { from: 0.46, to: 0.52, kind: "tunnel" },
    { from: 0.55, to: 0.57, kind: "tunnel" },
    { from: 0.76, to: 0.8, kind: "river" },
  ],
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The hour (18.5 → 30, i.e. 06:00 next day), how many stars are out (0–1) and how much sun (the rest). */
export function timeOfDay(p: number): { hour: number; stars: number; sun: number } {
  const q = Math.min(1, Math.max(0, p));
  const stars = smoothstep(0.05, 0.2, q) * (1 - smoothstep(0.8, 0.95, q));
  return { hour: 18.5 + 11.5 * q, stars, sun: 1 - stars };
}

/** What the window passes through at p. */
export function segmentAt(p: number, segments: Segment[]): "open" | "tunnel" | "river" {
  return segments.find((s) => p >= s.from && p <= s.to)?.kind ?? "open";
}
