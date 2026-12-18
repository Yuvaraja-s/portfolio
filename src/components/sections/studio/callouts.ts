/**
 * About's callouts: each stat is pinned to a point that moves with the walk
 * film. A pin track holds a frame range and one frame-normalised point
 * (0..1 from the top-left) every 12 frames; between keys it is linear.
 */

export type PinTrack = { label: string; frames: [number, number]; at: [number, number][] };

const KEY = 12;

export function pinAt(track: PinTrack, frame: number): [number, number] | null {
  const [a, b] = track.frames;
  if (frame < a || frame > b || !track.at.length) return null;
  const k = (frame - a) / KEY;
  const i = Math.min(Math.floor(k), track.at.length - 1);
  const j = Math.min(i + 1, track.at.length - 1);
  const t = i === j ? 0 : k - i;
  const p = track.at[i];
  const q = track.at[j];
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

/**
 * Until a film's tracks are authored: stat i holds a still point for its own
 * stretch of About's scroll after the summary (t is About's own progress 0..1).
 * `solo` (phones): the stretches don't overlap, so one stat shows at a time.
 */
export function defaultPin(i: number, count: number, t: number, solo = false): [number, number] | null {
  const POINTS: [number, number][] = [
    [0.56, 0.3],
    [0.62, 0.52],
    [0.5, 0.68],
    [0.68, 0.38],
  ];
  if (solo) {
    const span = 0.6 / count;
    const from = 0.4 + i * span;
    return t >= from && t < from + span ? POINTS[i % POINTS.length] : null;
  }
  const from = 0.4 + (i * 0.5) / count;
  return t >= from && t <= Math.min(1, from + 0.32) ? POINTS[i % POINTS.length] : null;
}
