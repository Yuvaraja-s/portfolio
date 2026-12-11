import { describe, expect, it } from "vitest";
import { services, stackLayers } from "../../data/resume";
import { RING_SKILLS, layerCard, layersTopDown, ringSkills, serviceCard, skillCard } from "./technology";

describe("chapter 03: the cards' content comes from the resume data", () => {
  it("the ring holds the twelve named skills, in order, each spelled as the data spells it", () => {
    expect(ringSkills().map((s) => s.name)).toEqual([
      "React.js", "JavaScript (ES6+)", "Node.js", "Express.js", "MongoDB", "Web3.js",
      "Smart Contract Integration", "Solidity", "Redis", "Docker", "Nginx", "Claude API",
    ]);
    expect(RING_SKILLS).toHaveLength(12);
  });

  it("each ring skill names where the data lists it: its stack layer, or else the service whose tags carry it", () => {
    for (const s of ringSkills()) {
      const layer = stackLayers.find((l) => l.skills.includes(s.name));
      const service = services.find((v) => v.tags.includes(s.name));
      expect(layer ?? service).toBeTruthy();
      expect(s.from).toBe(layer ? layer.label : service!.title);
    }
    expect(ringSkills().find((s) => s.name === "Solidity")!.from).toBe("Web3 integration");
  });

  it("the stack reads top to bottom: the data's last layer first", () => {
    expect(layersTopDown().map((l) => l.key)).toEqual([...stackLayers].reverse().map((l) => l.key));
  });

  it("a service card is numbered and lists that service's tags", () => {
    services.forEach((sv, i) => {
      const c = serviceCard(i);
      expect(c.no).toBe(String(i + 1).padStart(2, "0"));
      expect(c.kicker).toBe(`SERVICE ${c.no} / ${String(services.length).padStart(2, "0")}`);
      expect(c.lines).toEqual(sv.tags);
      expect(c.title).toBe("");
    });
  });

  it("a layer card is numbered top to bottom and lists that layer's skills", () => {
    layersTopDown().forEach((l, i) => {
      const c = layerCard(i);
      expect(c.no).toBe(String(i + 1).padStart(2, "0"));
      expect(c.kicker).toBe(`LAYER ${c.no}`);
      expect(c.lines).toEqual(l.skills);
    });
  });

  it("a skill card carries the skill's name and where it comes from", () => {
    ringSkills().forEach((s, i) => {
      expect(skillCard(i)).toEqual({ no: String(i + 1).padStart(2, "0"), kicker: s.from.toUpperCase(), title: s.name, lines: [] });
    });
  });
});
