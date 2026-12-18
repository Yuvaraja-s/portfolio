/** Whether the studio plays its films live or shows graded posters. Pure, entry-safe. */

export type StudioMode = "live" | "still";

/** Posters on phones (< 768 px), with reduced motion, without (or after losing) WebGL, or with Save-Data on. */
export function studioMode(o: { phone: boolean; reduced: boolean; gl: boolean; saveData: boolean }): StudioMode {
  return o.phone || o.reduced || !o.gl || o.saveData ? "still" : "live";
}

/** A phone that would be live but for its size gets the grain portrait alone, in a light canvas over the posters. */
export function phoneGrains(o: { phone: boolean; reduced: boolean; gl: boolean; saveData: boolean }): boolean {
  return o.phone && !o.reduced && o.gl && !o.saveData;
}

/** The browser's Save-Data hint, where it exists. */
export function saveDataOn(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}

/** A world's own canvas (studio or city) — not a lab stage releasing its context on the way out. */
export function isWorldCanvas(el: { closest(sel: string): unknown } | null | undefined): boolean {
  return !!el?.closest("[data-studio],[data-studio-portrait],[data-city-quality]");
}
