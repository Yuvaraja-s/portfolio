import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { buildTimeline, createScene, INTRO_BEATS, INTRO_SPAN, ROOF_SIZE, ROOF_Y, sampleCamera, timeAt } from "./choreography";
import { HERO_ROOF } from "./skyline";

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

describe("chapter 06: the final swing", () => {
  it("swings the hero away clear of every tower, at every quality tier", async () => {
    const { layoutSkyline, CITY, CITY_SEED } = await import("./skyline");
    const s = createScene();
    const tl = buildTimeline(s);
    for (const count of [300, 600, 900]) {
      const towers = layoutSkyline(CITY_SEED, { ...CITY, count });
      for (let t = INTRO_SPAN + 7.1; t <= INTRO_SPAN + 8; t += 0.02) {
        tl.time(t);
        const [x, y, z] = s.heroPos;
        // Standing on the hero's own roof is fine; dropping through it is not.
        const inside = towers.find((k) => y < k.h + (k.x === 0 && k.z === 0 ? -0.5 : 1) && Math.abs(x - k.x) < k.w / 2 + 1 && Math.abs(z - k.z) < k.d / 2 + 1);
        expect(inside, `hero at ${s.heroPos.map((v) => v.toFixed(1))} (t ${t.toFixed(2)}, ${count} towers)`).toBeUndefined();
      }
    }
  });
});

describe("chapter 01: the awakening", () => {
  it("lands the hero on the roof's pad and ends the intro orbiting close round them", () => {
    const s = createScene();
    const tl = buildTimeline(s);
    const angle = () => (Math.atan2(s.camPos[2] - s.heroPos[2], s.camPos[0] - s.heroPos[0]) * 180) / Math.PI;
    tl.time(0.8 * INTRO_SPAN);
    const before = angle();
    tl.time(INTRO_SPAN);
    expect(s.heroPos[1]).toBeCloseTo(HERO_ROOF.h, 5);
    expect(Math.hypot(s.heroPos[0] - HERO_ROOF.x, s.heroPos[2] - HERO_ROOF.z)).toBeLessThan(3); // the landing pad
    expect(Math.hypot(s.camPos[0] - s.heroPos[0], s.camPos[1] - s.heroPos[1], s.camPos[2] - s.heroPos[2])).toBeLessThanOrEqual(9);
    const turned = Math.abs(((angle() - before + 540) % 360) - 180);
    expect(turned).toBeGreaterThanOrEqual(90);
  });
});

describe("chapter 02: the origin", () => {
  it("crawls down the tower's +z face, chest to the wall, the camera outside and rolled −20° with it", () => {
    const s = createScene();
    const tl = buildTimeline(s);
    const face = ROOF_SIZE / 2;
    let lastY = ROOF_Y;
    for (const st of [1, 1.25, 1.5, 1.75, 2]) {
      tl.time(INTRO_SPAN + st);
      expect(s.hero).toBe("crawl");
      expect(s.heroPos[2] - face).toBeGreaterThan(0); // on the face, not inside the tower
      expect(s.heroPos[2] - face).toBeLessThan(1);
      expect(Math.sin(s.heroYaw)).toBeCloseTo(0, 5); // facing −z: against the face's normal, chest to the wall
      expect(Math.cos(s.heroYaw)).toBeCloseTo(-1, 5);
      expect((s.roll * 180) / Math.PI).toBeCloseTo(-20, 1);
      expect(s.camPos[2] - s.heroPos[2]).toBeGreaterThan(4);
      expect(s.heroPos[1]).toBeLessThanOrEqual(lastY); // only ever down the face
      lastY = s.heroPos[1];
    }
  });
});

describe("the intro swing", () => {
  /** Where the hero is on screen at time t: NDC x, y and whether it is in front of the camera. */
  const onScreen = (s: ReturnType<typeof createScene>, aspect: number) => {
    const cam = new THREE.PerspectiveCamera(s.fov, aspect, 0.1, 2000);
    cam.position.set(...s.camPos);
    cam.lookAt(...s.camTarget);
    cam.updateMatrixWorld(true);
    const p = new THREE.Vector3(s.heroPos[0], s.heroPos[1] + 0.9, s.heroPos[2]).project(cam);
    return { x: p.x, y: p.y, front: p.z < 1 && p.z > -1 };
  };

  it.each([
    ["desktop", 1440 / 900],
    ["phone", 390 / 844],
  ])("keeps the hero in frame while it swings in and lands (%s)", (_, aspect) => {
    const s = createScene();
    const tl = buildTimeline(s);
    let inFrame = 0, n = 0;
    for (let t = INTRO_BEATS.swing + 0.1; t <= INTRO_BEATS.land; t += 0.05) {
      tl.time(t);
      const p = onScreen(s, aspect);
      n++;
      if (p.front && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9) inFrame++;
    }
    expect(inFrame / n).toBeGreaterThanOrEqual(0.8);
  });
});
