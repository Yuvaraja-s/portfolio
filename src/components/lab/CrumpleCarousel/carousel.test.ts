import { describe, expect, it } from "vitest";
import { crumpleForOffset } from "./carousel";

describe("crumpleForOffset", () => {
  it("is flat at the centre and fully crumpled from about two items out, symmetric", () => {
    expect(crumpleForOffset(0)).toBe(0);
    expect(crumpleForOffset(0.2)).toBe(0);
    expect(crumpleForOffset(3)).toBe(1);
    expect(crumpleForOffset(-1)).toBe(crumpleForOffset(1));
    expect(crumpleForOffset(1)).toBeGreaterThan(0);
    expect(crumpleForOffset(1)).toBeLessThan(crumpleForOffset(1.8));
  });
});
