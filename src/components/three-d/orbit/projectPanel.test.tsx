import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ProjectPanel from "./ProjectPanel";
import { projects } from "../../../data/resume";

describe("ProjectPanel", () => {
  it("shows what the open list item shows", () => {
    projects.forEach((p, i) => {
      const html = renderToStaticMarkup(<ProjectPanel project={p} index={i} onClose={() => {}} />);
      const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      expect(html).toContain(esc(p.title));
      expect(html).toContain(esc(p.period));
      for (const pt of p.points) expect(html).toContain(esc(pt));
      if (p.live) expect(html).toContain(`href="${p.live}"`);
      if (p.repo) expect(html).toContain(`href="${p.repo}"`);
    });
  });
});
