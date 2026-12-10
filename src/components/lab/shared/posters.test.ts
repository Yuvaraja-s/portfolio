import { describe, expect, it } from "vitest";
import { posterSpec } from "./posters";

const PALETTE = ["#0b0c0f", "#16181d", "#2a2e37", "#3a3f4a", "#d9dee6", "#f2f4f7", "#a3acb9", "#e0213f"];

describe("posterSpec", () => {
  it("is deterministic, varies by index and stays in the palette", () => {
    expect(posterSpec(3)).toEqual(posterSpec(3));
    expect(JSON.stringify(posterSpec(3))).not.toBe(JSON.stringify(posterSpec(4)));
    for (let i = 0; i < 20; i++) {
      expect(PALETTE).toContain(posterSpec(i).bg);
      expect(PALETTE).toContain(posterSpec(i).fg);
    }
  });
});
