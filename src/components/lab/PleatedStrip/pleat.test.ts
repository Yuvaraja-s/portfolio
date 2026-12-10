import { describe, expect, it } from "vitest";
import { pleatAngle } from "./pleat";

describe("pleatAngle", () => {
  it("is closed at rest, opens with speed in either direction and never passes the cap", () => {
    expect(pleatAngle(0)).toBe(0);
    expect(pleatAngle(500)).toBeGreaterThan(0);
    expect(pleatAngle(-500)).toBe(pleatAngle(500));
    expect(pleatAngle(1e6)).toBeLessThanOrEqual(1.2);
  });
});
