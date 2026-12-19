/**
 * Scroll films: a clip cut into a WebP frame sequence (art/tools/frames.py)
 * and played by scroll. Pure lookups only, so the entry path stays free of three.js.
 */

/** `step`: each playable frame stands for every step-th source frame (phones, see phoneFilm). */
/**
 * `phone`: a portrait cut (the 9:16 middle at full height) phones play instead.
 * `fixed`: the one width this film is fetched at, whatever the screen (a phone's portrait cut).
 */
export type Film = {
  name: string;
  frames: number;
  aspect: number;
  widths: number[];
  pins?: unknown;
  step?: number;
  phone?: { width: number; aspect: number };
  fixed?: number;
};

/** Progress 0..1 through a film → the frame to show. */
export function frameIndex(film: Film, t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return Math.round(c * (film.frames - 1));
}

/** URL of frame i at a given width, under the site base (e.g. "/portfolio/"). */
export function frameUrl(base: string, film: Film, i: number, width: number): string {
  return `${base}studio/${film.name}/${film.fixed ?? width}/${String(i * (film.step ?? 1)).padStart(4, "0")}.webp`;
}

/**
 * Smallest encoded width that covers the view (dpr capped at 1.5), else the
 * largest. The film is cover-cropped, so a tall view needs the frame width its
 * height implies (a phone shows only the middle of a 16:9 frame).
 */
export function pickWidth(film: Film, cssWidth: number, dpr: number, cssHeight = 0): number {
  const need = Math.max(cssWidth, cssHeight * film.aspect) * Math.min(dpr, 1.5);
  const ws = [...film.widths].sort((a, b) => a - b);
  return ws.find((w) => w >= need) ?? ws[ws.length - 1];
}
