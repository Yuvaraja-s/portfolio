import { principles, profile, projects, services, stackLayers } from "../../data/resume";
import { FRAMES } from "../../data/makingOf";

/** Demo content for the lab: the owner's real projects, copy and images only. */
export const labProjects = projects.map(({ key, title, period, kind, accent, description, stack }) => ({
  key,
  title,
  period,
  kind,
  accent,
  description,
  stack,
}));

export type LabProject = (typeof labProjects)[number];

/** Screenshots of this site at earlier commits, captioned as exactly that. */
export const labShots = FRAMES.map((f) => ({ src: f.src, caption: `This site · ${f.date} · ${f.note}` }));

export type LabShot = (typeof labShots)[number];

export { principles, profile, services, stackLayers };
