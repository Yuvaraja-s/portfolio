import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillsStill } from "./SkillsStill";
import { layersTopDown } from "../../sections/technology";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("SkillsStill", () => {
  it("shows the layer's name and every skill in it", () => {
    layersTopDown().forEach((l, i) => {
      const html = renderToStaticMarkup(<SkillsStill layer={i} />);
      expect(html).toContain(esc(l.label));
      for (const s of l.skills) expect(html).toContain(esc(s));
    });
  });
});
