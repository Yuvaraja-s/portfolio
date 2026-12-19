import { SECTION_IDS, type SectionId } from "../../lib/world";

/** One of the film's six chapters and the page sections it tells. */
export type CityChapter = { n: number; title: string; subtitle: string; sections: SectionId[] };

export const CITY_CHAPTERS: CityChapter[] = [
  { n: 1, title: "THE AWAKENING", subtitle: "A rooftop above the rain", sections: ["top"] },
  { n: 2, title: "ABOUT", subtitle: "Full Stack Web Developer", sections: ["about", "approach"] },
  { n: 3, title: "SKILLS", subtitle: "MERN · Web3 · AI", sections: ["services", "stack"] },
  { n: 4, title: "PROJECTS", subtitle: "", sections: ["projects"] },
  { n: 5, title: "EXPERIENCE", subtitle: "Where I have shipped production code.", sections: ["experience", "education"] },
  { n: 6, title: "CONTACT", subtitle: "Let's talk.", sections: ["contact"] },
];

const station = (id: SectionId) => SECTION_IDS.indexOf(id);

export function chapterOfSection(id: SectionId): CityChapter {
  return CITY_CHAPTERS.find((c) => c.sections.includes(id))!;
}

/**
 * The chapter a camera station is in, and how far through it (0..1 across
 * its own stations; a one-section chapter runs 0 → 1 on the way to the next).
 */
export function chapterAt(s: number): { index: number; local: number } {
  let index = 0;
  for (let i = 0; i < CITY_CHAPTERS.length; i++) if (station(CITY_CHAPTERS[i].sections[0]) <= s + 1e-3) index = i;
  const secs = CITY_CHAPTERS[index].sections;
  const first = station(secs[0]), last = station(secs[secs.length - 1]);
  const local = Math.min(1, Math.max(0, (s - first) / Math.max(1, last - first)));
  return { index, local };
}
