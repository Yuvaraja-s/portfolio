import { describe, expect, it } from "vitest";
import { parseWorld } from "./experience";

describe("parseWorld", () => {
  it("defaults to the city", () => {
    expect(parseWorld("", null)).toBe("city");
  });
  it("sends an old ?world=dive link to the city (the Dive is gone)", () => {
    expect(parseWorld("?world=dive", null)).toBe("city");
    expect(parseWorld("", "dive")).toBe("city");
  });
  it("ignores worlds that are not ready yet", () => {
    expect(parseWorld("?world=request", null)).toBe("city");
  });
  it("ignores unknown values in the URL and in storage", () => {
    expect(parseWorld("?world=nonsense", "city")).toBe("city");
    expect(parseWorld("", "garbage")).toBe("city");
  });
});
