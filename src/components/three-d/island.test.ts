import { describe, expect, it } from "vitest";
import { islandLive } from "./island";
const ok = { studio: "live", reduced: false, gl: true, saveData: false };
describe("islandLive", () => {
  it("is live on a capable device", () => expect(islandLive(ok)).toBe(true));
  it("is live when the city world (no studio attribute) is up", () => expect(islandLive({ ...ok, studio: undefined })).toBe(true));
  it("is still with the studio in stills, reduced motion, no WebGL or Save-Data", () => {
    expect(islandLive({ ...ok, studio: "still" })).toBe(false);
    expect(islandLive({ ...ok, reduced: true })).toBe(false);
    expect(islandLive({ ...ok, gl: false })).toBe(false);
    expect(islandLive({ ...ok, saveData: true })).toBe(false);
  });
});

import { nearestIsland } from "./island";
describe("nearestIsland", () => {
  it("gives the one WebGL slot to the island nearest the middle of the screen", () => {
    const vh = 800;
    expect(nearestIsland([{ id: "a", top: -900, bottom: 100 }, { id: "b", top: 500, bottom: 1300 }], vh)).toBe("b");
    expect(nearestIsland([{ id: "a", top: -300, bottom: 700 }, { id: "b", top: 900, bottom: 1700 }], vh)).toBe("a");
  });
  it("prefers the island on screen over one merely near", () => {
    expect(nearestIsland([{ id: "a", top: 780, bottom: 1600 }, { id: "b", top: -2000, bottom: -10 }], 800)).toBe("a");
  });
  it("is null with none", () => expect(nearestIsland([], 800)).toBeNull());
});

import { islandCan } from "./island";
describe("islandCan (the layout the section reserves)", () => {
  it("holds the 3D layout whenever the piece may run, mounted or not, so scrolling never reflows the page", () => {
    expect(islandCan({ live: true, failed: false })).toBe(true);
  });
  it("gives the plain copy back for good once the piece has failed to load", () => {
    expect(islandCan({ live: true, failed: true })).toBe(false);
  });
  it("is plain when the piece may not run", () => expect(islandCan({ live: false, failed: false })).toBe(false));
});
