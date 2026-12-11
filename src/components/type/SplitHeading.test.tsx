import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SplitHeading from "./SplitHeading";
import AnimatedText from "./AnimatedText";

describe("SplitHeading", () => {
  it("keeps the real heading text readable and hides the animated pieces", () => {
    const html = renderToStaticMarkup(<SplitHeading as="h1" text={"THE CITY\nNEVER"} effect="rise" />);
    expect(html.startsWith("<h1")).toBe(true);
    expect(html).toContain('<span class="sr-only">THE CITY NEVER</span>');
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/class="t-split-char"/g)).toHaveLength(12); // THECITY + NEVER
    expect(html.match(/class="t-split-line"/g)).toHaveLength(2);
  });

  it("splits by words when asked", () => {
    const html = renderToStaticMarkup(<SplitHeading text="FULL STACK DEVELOPER" by="words" effect="track" />);
    expect(html.match(/class="t-split-char"/g)).toHaveLength(3);
    expect(html).toContain('data-effect="track"');
  });
});

describe("AnimatedText", () => {
  it("keeps the sentence readable and splits it into word pieces", () => {
    const html = renderToStaticMarkup(<AnimatedText text="BUILDING DIGITAL EXPERIENCES BEYOND LIMITS." />);
    expect(html).toContain('<span class="sr-only">BUILDING DIGITAL EXPERIENCES BEYOND LIMITS.</span>');
    expect(html.match(/class="t-anim-word"/g)).toHaveLength(5);
  });
});
