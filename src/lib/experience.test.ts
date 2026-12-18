import { describe, expect, it } from "vitest";
import { parseWorld } from "./experience";

describe("parseWorld", () => {
  it("defaults to the studio", () => {
    expect(parseWorld("", null)).toBe("studio");
  });
  it("keeps the city selectable by link and by stored choice", () => {
    expect(parseWorld("?world=city", null)).toBe("city");
    expect(parseWorld("", "city")).toBe("city");
  });
  it("sends an old ?world=dive link to the default (the Dive is gone)", () => {
    expect(parseWorld("?world=dive", null)).toBe("studio");
    expect(parseWorld("", "dive")).toBe("studio");
  });
  it("ignores worlds that are not ready yet", () => {
    expect(parseWorld("?world=request", null)).toBe("studio");
  });
  it("ignores unknown values in the URL and in storage", () => {
    expect(parseWorld("?world=nonsense", "city")).toBe("city");
    expect(parseWorld("", "garbage")).toBe("studio");
  });
});
