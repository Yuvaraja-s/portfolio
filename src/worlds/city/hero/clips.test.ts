import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { buildStandInClips, clipFor, fitHeight, tracksReader, STAND_IN_BONES } from "./clips";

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

describe("stand-in hands and idle", () => {
  const FINGERS = ["Index", "Middle", "Ring", "Pinky"].flatMap((f) => [1, 2, 3].flatMap((j) => [`LeftHand${f}${j}`, `RightHand${f}${j}`]));
  const clips = buildStandInClips([...BONES, "LeftArm", "LeftForeArm", "LeftHand", ...FINGERS, "LeftHandThumb1", "RightHandThumb1"]);
  /** The z rotation (character space) of a bone's track at frame i. */
  const zAt = (clip: THREE.AnimationClip, bone: string, i = 0) => {
    const tr = clip.tracks.find((x) => x.name === `${bone}.quaternion`);
    if (!tr) return null;
    return new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(tr.values, i * 4)).z;
  };

  it("drives the finger bones (Mixamo names) as well as the body", () => {
    for (const f of FINGERS) expect(STAND_IN_BONES).toContain(f);
  });
  it("relaxes the fingers toward the palm in every state, never flat and splayed (T-pose hands)", () => {
    for (const c of Object.values(clips)) {
      const l = zAt(c, "LeftHandMiddle1")!, r = zAt(c, "RightHandMiddle1")!;
      expect(l).toBeLessThan(-0.15); // left fingers point +x: curling toward the palm turns them about -z
      expect(r).toBeGreaterThan(0.15);
    }
  });
  it("closes the raised hand into a fist in the hero pose", () => {
    expect(zAt(clips.heroPose, "RightHandIndex2")!).toBeGreaterThan(zAt(clips.idle, "RightHandIndex2")! + 0.5);
  });
  it("moves visibly while idle: the upper body sways at least 4°", () => {
    let most = 0;
    for (const bone of ["Spine", "Spine1", "Spine2", "Head"]) {
      const tr = clips.idle.tracks.find((x) => x.name === `${bone}.quaternion`)!;
      const first = new THREE.Quaternion().fromArray(tr.values, 0);
      for (let i = 0; i < tr.values.length; i += 4) most = Math.max(most, first.angleTo(new THREE.Quaternion().fromArray(tr.values, i)));
    }
    expect(most).toBeGreaterThan(THREE.MathUtils.degToRad(4));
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
