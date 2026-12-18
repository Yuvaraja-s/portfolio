/**
 * Scroll timeline: page progress → which chapter, how far into it, and how far
 * through the transition that opens it. A pure function of progress, so
 * scrolling back reverses every transition exactly.
 */
import type { SectionId } from "../../lib/world";

export type Transition = "grains" | "wipe" | "seam" | "none";
export type Chapter = { id: SectionId; film: string | null; side: "left" | "right"; enter: Transition };

export const CHAPTERS: Chapter[] = [
  { id: "top", film: null, side: "left", enter: "none" },
  { id: "about", film: "walk", side: "right", enter: "grains" },
  { id: "stack", film: "bust-plate", side: "left", enter: "wipe" },
  { id: "projects", film: null, side: "left", enter: "wipe" },
  { id: "experience", film: "passage", side: "right", enter: "seam" },
  { id: "contact", film: "city-close", side: "left", enter: "seam" },
];

/** Share of a chapter's span that its opening transition takes. */
export const TRANSITION_SHARE = 0.12;

export type Sample = { chapter: number; local: number; transition: number; kind: Transition };

/** `spans` are each chapter's share of the page (any units); progress is 0..1 over the whole page. */
export function sample(progress: number, spans: number[]): Sample {
  const total = spans.reduce((a, b) => a + b, 0);
  const at = Math.min(1, Math.max(0, progress)) * total;
  let start = 0;
  let chapter = spans.length - 1;
  for (let i = 0; i < spans.length; i++) {
    if (at < start + spans[i] || i === spans.length - 1) {
      chapter = i;
      break;
    }
    start += spans[i];
  }
  const span = spans[chapter];
  const local = span > 0 ? Math.min(1, Math.max(0, (at - start) / span)) : 1;
  const transition = Math.min(1, local / TRANSITION_SHARE);
  return { chapter, local, transition, kind: CHAPTERS[chapter]?.enter ?? "none" };
}
