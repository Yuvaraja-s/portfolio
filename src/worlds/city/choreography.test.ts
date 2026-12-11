import { describe, expect, it } from "vitest";
import { buildTimeline, createScene, INTRO_SPAN, ROOF_SIZE, ROOF_Y, sampleCamera, timeAt } from "./choreography";

describe("timeAt", () => {
  it("plays the intro at the top and follows the station after it", () => {
    expect(timeAt(0, 0.5)).toBe(0.5 * INTRO_SPAN);
    expect(timeAt(2.3, 1)).toBeCloseTo(INTRO_SPAN + 2.3);
  });

  it("skips the intro once the reader scrolls or jumps away (Review Focus 1)", () => {
    expect(timeAt(8, 0.2)).toBe(INTRO_SPAN + 8);
  });
});

describe("buildTimeline", () => {
  it("is paused and spans the intro plus eight stations", () => {
    const tl = buildTimeline(createScene());
    expect(tl.paused()).toBe(true);
    expect(tl.duration()).toBeCloseTo(INTRO_SPAN + 8, 6);
  });

  it("walks the six chapters and reverses onto exactly the same state", () => {
    const s = createScene();
    const tl = buildTimeline(s);
    tl.time(0);
    expect(s).toMatchObject({ fade: 1, hero: "hidden", set: 0 });
    tl.time(INTRO_SPAN);
    expect(s).toMatchObject({ fade: 0, hero: "idle", set: 0 });
    const atRoof = structuredClone(s);
    tl.time(INTRO_SPAN + 3.5);
    expect(s.set).toBe(1); // stack: the lab
    tl.time(INTRO_SPAN + 5);
    expect(s.set).toBe(2); // projects
    expect(s.portal).toBe(1);
    tl.time(INTRO_SPAN + 7);
    expect(s.weather.storm).toBeGreaterThan(0.6); // final mission
    tl.time(INTRO_SPAN + 8);
    expect(s.hero).toBe("swing");
    expect(s.fade).toBeGreaterThan(0.8);
    tl.time(INTRO_SPAN);
    expect(s).toEqual(atRoof); // reverse lands on exactly the same state
  });

  it("lands on the same state whether a station is reached by scrolling or by a jump", () => {
    const scrolled = createScene();
    const a = buildTimeline(scrolled);
    for (let t = 0; t <= INTRO_SPAN + 6; t += 0.05) a.time(t);
    a.time(INTRO_SPAN + 6);
    const jumped = createScene();
    buildTimeline(jumped).time(INTRO_SPAN + 6);
    expect(jumped).toEqual(scrolled);
  });
});

describe("sampleCamera", () => {
  it("never puts the city camera inside the hero's building", () => {
    const half = ROOF_SIZE / 2 + 0.5;
    const inside = sampleCamera(0.01).filter(({ pos: [x, y, z], set }) => set === 0 && Math.abs(x) < half && Math.abs(z) < half && y < ROOF_Y + 0.5);
    expect(inside).toEqual([]);
  });
});

describe("swing anchors", () => {
  it("names an anchor for each swing and none elsewhere, also when scrubbed back", async () => {
    const { SWING_ANCHORS } = await import("./choreography");
    const s = createScene();
    const tl = buildTimeline(s);
    const at = (t: number) => (tl.time(t), { hero: s.hero, anchor: s.anchor });
    expect(at(2.2)).toEqual({ hero: "swing", anchor: 1 });
    expect(at(INTRO_SPAN)).toEqual({ hero: "idle", anchor: 0 });
    expect(at(INTRO_SPAN + 7.6)).toEqual({ hero: "swing", anchor: 2 });
    expect(at(2.2).anchor).toBe(1);
    expect(at(0.5).anchor).toBe(0);
    expect(SWING_ANCHORS[0]).toBeNull();
  });

  it("puts each anchor on a tower's top corner at every quality tier", async () => {
    const { SWING_ANCHORS } = await import("./choreography");
    const { layoutSkyline, CITY, CITY_SEED } = await import("./skyline");
    for (const count of [300, 600, 900]) {
      const towers = layoutSkyline(CITY_SEED, { ...CITY, count });
      for (const a of SWING_ANCHORS.slice(1)) {
        const on = towers.some((t) => Math.abs(t.h - a![1]) < 0.5 && Math.abs(Math.abs(a![0] - t.x) - t.w / 2) < 0.5 && Math.abs(Math.abs(a![2] - t.z) - t.d / 2) < 0.5);
        expect(on, `anchor ${a} at ${count} towers`).toBe(true);
      }
    }
  });
});
