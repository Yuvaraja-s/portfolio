import { services, stackLayers, type StackLayer } from "../../data/resume";

/** What a chapter 03 card image shows: a number, a small kicker, an optional title and a few lines (all from the data). */
export type TechCard = { no: string; kicker: string; title: string; lines: string[] };

/** The skills on the holo ring, spelled exactly as the data spells them. */
export const RING_SKILLS = [
  "React.js", "JavaScript (ES6+)", "Node.js", "Express.js", "MongoDB", "Web3.js",
  "Smart Contract Integration", "Solidity", "Redis", "Docker", "Nginx", "Claude API",
] as const;

const no = (i: number) => String(i + 1).padStart(2, "0");

/** Each ring skill with where the data lists it: its stack layer's label, or else the title of the service whose tags carry it. */
export function ringSkills(): { name: string; from: string }[] {
  return RING_SKILLS.map((name) => {
    const layer = stackLayers.find((l) => l.skills.includes(name));
    const service = services.find((v) => v.tags.includes(name));
    return { name, from: layer?.label ?? service?.title ?? "" };
  });
}

/** The stack top to bottom (the data lists it from the foundation up). */
export const layersTopDown = (): StackLayer[] => [...stackLayers].reverse();

export const serviceCard = (i: number): TechCard => ({
  no: no(i),
  kicker: `SERVICE ${no(i)} / ${no(services.length - 1)}`,
  title: "",
  lines: services[i].tags,
});

export const layerCard = (i: number): TechCard => ({ no: no(i), kicker: `LAYER ${no(i)}`, title: "", lines: layersTopDown()[i].skills });

export const skillCard = (i: number): TechCard => {
  const s = ringSkills()[i];
  return { no: no(i), kicker: s.from.toUpperCase(), title: s.name, lines: [] };
};
