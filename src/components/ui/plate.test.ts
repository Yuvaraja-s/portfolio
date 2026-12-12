import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import Plate from "./Plate";

const css = readFileSync(fileURLToPath(new URL("../../styles/globals.css", import.meta.url)), "utf8");

describe("Plate", () => {
  it("renders its children on a plate", () => {
    const el = Plate({ children: "x" });
    expect(el.props.className).toContain("plate");
    expect(el.props.children).toBe("x");
  });

  it("goes solid when the visitor asks for less transparency", () => {
    const block = css.match(/@media \(prefers-reduced-transparency: reduce\)\s*\{([\s\S]*?)\n\}/);
    expect(block?.[1]).toMatch(/\.plate[\s\S]*background:\s*#08090c/);
  });

  it("has a visible focus ring and a pressed state for buttons", () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px[^}]*outline-offset:\s*2px/);
    expect(css).toMatch(/\.btn-primary:active[\s\S]*?scale\(\.97\)/);
  });
});
