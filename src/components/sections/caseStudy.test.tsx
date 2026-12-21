import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { projects } from "../../data/resume";
import CaseStudy from "./CaseStudy";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("CaseStudy", () => {
  it("opens the project it is given, with its description and its links (the passes it replaces carried them)", () => {
    const p = projects.find((x) => x.live || x.repo)!;
    const html = renderToStaticMarkup(<CaseStudy projectKey={p.key} onPick={() => {}} />);
    expect(html).toContain(esc(p.description));
    if (p.live) expect(html).toContain(`href="${esc(p.live)}"`);
    if (p.repo) expect(html).toContain(`href="${esc(p.repo)}"`);
    expect(html).toMatch(new RegExp(`<h3[^>]*>\\s*${esc(p.title).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  });
});
