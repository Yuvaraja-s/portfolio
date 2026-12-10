import type { SectionId } from "../lib/world";
import type { WorldKey } from "../lib/experience";
import { DIVE_CHAPTERS, type Chapter } from "./dive/chapters";

const CHAPTERS: Partial<Record<WorldKey, Record<SectionId, Chapter>>> = { dive: DIVE_CHAPTERS };

/** 0 → "0 m", -1500 → "−1,500 m" (true minus sign). */
export function formatDepth(m: number): string {
  const n = Math.round(Math.abs(m)).toLocaleString("en-US");
  return `${Math.round(m) < 0 ? "−" : ""}${n} m`;
}

export function chapterOf(id: SectionId, w: WorldKey = "dive"): Chapter {
  return (CHAPTERS[w] ?? DIVE_CHAPTERS)[id];
}

/** The small readout line above a chapter title, e.g. "−40 m · SHALLOWS · the frontend". */
export function chapterReadout(id: SectionId, w: WorldKey = "dive"): string {
  const c = chapterOf(id, w);
  return [formatDepth(c.depth), c.label, c.note].filter(Boolean).join(" · ");
}
