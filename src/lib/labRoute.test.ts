import { describe, expect, it } from "vitest";
import { labHref, parseLabRoute } from "./labRoute";

describe("parseLabRoute", () => {
  it("is null off the lab", () => {
    expect(parseLabRoute("")).toBeNull();
    expect(parseLabRoute("#/making-of")).toBeNull();
    expect(parseLabRoute("#/labx")).toBeNull();
  });

  it("reads the list view", () => {
    expect(parseLabRoute("#/lab")).toEqual({ id: null, reduced: false, frame: false });
    expect(parseLabRoute("#/lab/")).toEqual({ id: null, reduced: false, frame: false });
  });

  it("reads a single component with its flags", () => {
    expect(parseLabRoute("#/lab/step-path")).toEqual({ id: "step-path", reduced: false, frame: false });
    expect(parseLabRoute("#/lab/step-path?reduced=1&frame=1")).toEqual({ id: "step-path", reduced: true, frame: true });
  });
});

describe("labHref", () => {
  it("builds lab links", () => {
    expect(labHref("merci", { reduced: true, frame: true })).toBe("#/lab/merci?reduced=1&frame=1");
    expect(labHref(null)).toBe("#/lab");
  });
});
