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
