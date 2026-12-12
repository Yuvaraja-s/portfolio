import { describe, expect, it } from "vitest";
import { layers } from "./WorldHost";

describe("WorldHost layers", () => {
  it("keeps the pictures under the scene, and keeps them when the scene is gone", () => {
    expect(layers({ still: false, media: true })).toEqual({ media: true, backdrop: false, scene: true });
    expect(layers({ still: true, media: true })).toEqual({ media: true, backdrop: false, scene: false });
  });
  it("without pictures, shows exactly one of scene and backdrop", () => {
    expect(layers({ still: false, media: false })).toEqual({ media: false, backdrop: false, scene: true });
    expect(layers({ still: true, media: false })).toEqual({ media: false, backdrop: true, scene: false });
  });
});
