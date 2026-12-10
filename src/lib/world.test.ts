import { describe, expect, it } from "vitest";
import { stationAt } from "./world";

/** Where sectionScrollTarget parks a section, plus half a screen: the probe the station is read at. */
const parkedProbe = (s: { top: number; height: number }, vh: number) =>
  (s.height < vh - 120 ? s.top + s.height / 2 - vh / 2 : s.top - 72) + vh / 2;

describe("stationAt", () => {
  const vh = 844;
  const sections = [
    { top: 0, height: 900 },
    { top: 900, height: 2000 },
    { top: 2900, height: 400 },
    { top: 3300, height: 1500 },
  ];

  it("a tall section parked under the navbar reads as that section exactly", () => {
    expect(stationAt(parkedProbe(sections[1], vh), vh, sections)).toBe(1);
    expect(stationAt(parkedProbe(sections[3], vh), vh, sections)).toBe(3);
  });

  it("a short section centred on screen reads as that section exactly", () => {
    expect(stationAt(parkedProbe(sections[2], vh), vh, sections)).toBe(2);
  });

  it("the top of the page is station 0", () => {
    expect(stationAt(vh / 2, vh, sections)).toBe(0);
  });

  it("between two sections the station glides", () => {
    const s = stationAt(2900 - 100, vh, sections);
    expect(s).toBeGreaterThan(1);
    expect(s).toBeLessThan(2);
  });

  it("the last section reads as itself at the very bottom, even when it cannot be centred", () => {
    const page = [...sections, { top: 4800, height: 600 }];
    const docHeight = 5400;
    const maxProbe = docHeight - vh / 2;
    expect(stationAt(maxProbe, vh, page, maxProbe)).toBe(4);
  });
});
