import { describe, expect, it } from "vitest";
import { isTap, shouldFireWeb } from "./webShooter";

const SELECTOR = "a, button, input, textarea, select, label, summary, [role=button], [contenteditable], [data-no-web]";

describe("shouldFireWeb", () => {
  it("never fires from a link, button, form field or opted-out element", () => {
    let asked = "";
    const onControl = { closest: (sel: string) => ((asked = sel), {}) };
    expect(shouldFireWeb(onControl)).toBe(false);
    expect(asked).toBe(SELECTOR);
  });
  it("fires on empty scene", () => {
    expect(shouldFireWeb({ closest: () => null })).toBe(true);
  });
});

describe("isTap", () => {
  it("counts a short, still touch as a tap", () => {
    expect(isTap(3, 4, 120)).toBe(true);
  });
  it("does not count a drag or a long press", () => {
    expect(isTap(8, 8, 120)).toBe(false); // 11.3 px
    expect(isTap(0, 0, 250)).toBe(false);
  });
});
