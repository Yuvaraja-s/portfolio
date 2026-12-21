import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Stack from "./Stack";

describe("My Stack", () => {
  it("names each layer beside the bust without repeating its tools: the keys below list them", () => {
    const html = renderToStaticMarkup(<Stack />);
    const layers = html.split('class="stack-layer"').slice(1).map((f) => f.split("</figure>")[0]).slice(0, 6); // the bust's copy; the keys' still stand-in follows
    expect(layers).toHaveLength(6);
    for (const f of layers) {
      expect(f).toContain('class="stack-name"');
      expect(f).not.toContain("stack-tools");
    }
  });
});
