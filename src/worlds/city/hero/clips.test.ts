import { describe, expect, it } from "vitest";
import { buildStandInClips, clipFor, fitHeight, tracksReader } from "./clips";

const BONES = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head", "RightArm", "RightForeArm", "RightHand"];

describe("clipFor", () => {
  it("finds a model's own clip by alias, after the last |, ignoring case", () => {
    expect(clipFor("idle", ["Armature|Idle"])).toBe("Armature|Idle");
    expect(clipFor("webShot", ["mixamo.com|Shoot"])).toBe("mixamo.com|Shoot");
    expect(clipFor("heroPose", ["Rig|VICTORY"])).toBe("Rig|VICTORY");
  });
  it("returns null when the model has nothing for the state", () => {
    expect(clipFor("crawl", ["Idle"])).toBeNull();
    expect(clipFor("hidden", ["Idle"])).toBeNull();
  });
});

describe("buildStandInClips", () => {
  it("makes a clip for every visible state, only on the bones given", () => {
    const clips = buildStandInClips(BONES);
    expect(Object.keys(clips)).toHaveLength(9);
    for (const c of Object.values(clips)) {
      expect(c.tracks.length).toBeGreaterThan(0);
      for (const t of c.tracks) expect(BONES).toContain(t.name.split(".")[0]);
    }
  });
  it("loops idle seamlessly", () => {
    const clips = buildStandInClips(BONES);
    expect(Array.from(clips.idle.tracks[0].values.slice(0, 4))).toEqual(Array.from(clips.idle.tracks[0].values.slice(-4)));
  });
});

describe("fitHeight", () => {
  it("scales a model to the hero's height", () => {
    expect(fitHeight([0, 0, 0], [0.5, 180, 0.3], 1.8)).toBeCloseTo(0.01);
    expect(fitHeight([0, -0.9, 0], [0.5, 0.9, 0.3], 1.8)).toBeCloseTo(1);
  });
  it("leaves a flat or broken box at scale 1", () => {
    expect(fitHeight([0, 2, 0], [1, 2, 1], 1.8)).toBe(1);
    expect(fitHeight([0, Number.NaN, 0], [1, 2, 1], 1.8)).toBe(1);
  });
});

describe("tracksReader", () => {
  it("turns the head to the reader while idle on the roof or crawling the wall", () => {
    expect(tracksReader("idle")).toBe(true);
    expect(tracksReader("crawl")).toBe(true); // spec chapter 02: "wall crawl; head tracks the reader"
  });
  it("keeps the head forward in flight and in the set moves", () => {
    for (const st of ["swing", "jump", "land", "heroPose", "transition", "hidden"] as const) expect(tracksReader(st)).toBe(false);
  });
});
