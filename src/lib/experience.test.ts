import { describe, expect, it } from "vitest";
import { parseWorld } from "./experience";

describe("parseWorld", () => {
  it("defaults to the dive", () => {
    expect(parseWorld("", null)).toBe("dive");
  });
  it("lets a ready ?world= win over the stored choice", () => {
    expect(parseWorld("?world=dive", "blueprint")).toBe("dive");
  });
  it("ignores worlds that are not ready yet", () => {
    expect(parseWorld("?world=request", null)).toBe("dive");
  });
  it("ignores unknown values in the URL and in storage", () => {
    expect(parseWorld("?world=nonsense", "dive")).toBe("dive");
    expect(parseWorld("", "garbage")).toBe("dive");
  });
});
