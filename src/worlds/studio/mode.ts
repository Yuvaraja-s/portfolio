/** Whether the studio plays its films live or shows graded posters. Pure, entry-safe. */

export type StudioMode = "live" | "still";

/**
 * Stills with reduced motion, without (or after losing) WebGL, or with Save-Data on.
 * Phones are live too, playing each film from fewer frames (phoneFilm).
 */
export function studioMode(o: { phone: boolean; reduced: boolean; gl: boolean; saveData: boolean }): StudioMode {
  return o.reduced || !o.gl || o.saveData ? "still" : "live";
}

/** Phones play each film from every PHONE_STEP-th frame, at full sharpness: the same motion for half the data. */
export const PHONE_STEP = 2;

/** A film as phones play it: fewer frames, each fetched as the source frame it stands for (frameUrl), from its portrait cut where it has one. */
export function phoneFilm<F extends { frames: number; aspect?: number; phone?: { width: number; aspect: number } }>(
  film: F,
): F & { step: number; fixed?: number } {
  const cut = film.phone ? { aspect: film.phone.aspect, fixed: film.phone.width } : {};
  return { ...film, ...cut, frames: Math.ceil(film.frames / PHONE_STEP), step: PHONE_STEP };
}

/** The browser's Save-Data hint, where it exists. */
export function saveDataOn(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}

/** A world's own canvas (studio or city) — not a lab stage releasing its context on the way out. */
export function isWorldCanvas(el: { closest(sel: string): unknown } | null | undefined): boolean {
  return !!el?.closest("[data-studio],[data-city-quality]");
}
