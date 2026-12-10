import type { SectionId } from "../../lib/world";

export type Chapter = { depth: number; label: string; note?: string };

/** The Dive's chapters: one depth per section. Depths are presentation, not claims. */
export const DIVE_CHAPTERS: Record<SectionId, Chapter> = {
  top: { depth: 0, label: "SURFACE" },
  about: { depth: -5, label: "THE BREAK" },
  services: { depth: -40, label: "SHALLOWS", note: "the frontend" },
  stack: { depth: -200, label: "THE LAYERS" },
  experience: { depth: -600, label: "TWILIGHT", note: "the API" },
  projects: { depth: -1500, label: "THE DEEP", note: "the backend" },
  approach: { depth: -3000, label: "PRESSURE", note: "security" },
  education: { depth: -4000, label: "SEABED", note: "foundations" },
  contact: { depth: 0, label: "SURFACED", note: "200 OK" },
};
