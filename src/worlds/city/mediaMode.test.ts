import { describe, expect, it } from "vitest";
import { cityLayers } from "./mediaMode";

describe("cityLayers", () => {
  it("over the pictures, draws only the live pieces", () => {
    expect(cityLayers(true)).toEqual({
      sky: false, skyline: false, streets: false, rooftops: false, traffic: false,
      rain: true, lab: true, multiverse: true, hero: true, webs: true, portal: true,
      labRoom: false, multiverseSky: false,
    });
  });
  it("without pictures, draws the whole city as before", () => {
    expect(Object.values(cityLayers(false)).every(Boolean)).toBe(true);
  });
});
