/** Whether the studio plays its films live or shows graded posters. Pure, entry-safe. */

export type StudioMode = "live" | "still";

/**
 * Stills with reduced motion, without (or after losing) WebGL, or with Save-Data on.
 * Phones are live (portrait, bust, wall) but draw each film's poster, not its frames (posterUrl).
 */
export function studioMode(o: { phone: boolean; reduced: boolean; gl: boolean; saveData: boolean }): StudioMode {
  return o.reduced || !o.gl || o.saveData ? "still" : "live";
}

/** A film as phones play it: its poster as the only frame (with posterUrl, the cache fetches just that). */
export function posterFilm<F extends { frames: number }>(film: F): F {
  return { ...film, frames: 1 };
}

/** A film frame's URL → that film's poster at the same width (".../walk/720/0012.webp" → ".../walk/poster-720.webp"). */
export function posterUrl(url: string): string {
  return url.replace(/\/([^/]+)\/(\d+)\/\d+\.webp$/, "/$1/poster-$2.webp");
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
