/** The studio's chapters, by their first section (the same order as CHAPTERS in worlds/studio/timeline.ts). Entry-safe. */
export const STUDIO_CHAPTER_IDS = ["top", "about", "stack", "projects", "experience", "contact"] as const;

/** The chapter the reader is in: the last whose first section has reached mid-screen (as spansFrom draws them). */
export function studioChapterAt(tops: (number | null)[], scrollY: number, vh: number): number {
  let index = 0;
  for (let i = 1; i < tops.length; i++) {
    const t = tops[i];
    if (t != null && scrollY >= t - vh * 0.5) index = i;
  }
  return index;
}
