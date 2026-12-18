import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { INTRO_SPAN, ROOF_SIZE } from "../choreography";
import { MATCH_CH1, MATCH_CH2, MATCH_CH5, matchAt, matchView, matchWeight, type VideoCam } from "./match";

const ROOF: [number, number, number] = [0, 60, 0];

/** Where a world point lands on a w×h screen for the view matchView returns. */
function project(p: [number, number, number], w: number, h: number, focus: number, video: VideoCam = MATCH_CH1, spot = ROOF) {
  const v = matchView(video, spot, w, h, focus);
  const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.1, 2000);
  cam.position.set(...v.pos);
  cam.lookAt(new THREE.Vector3(...v.target));
  cam.updateMatrixWorld();
  const s = new THREE.Vector3(...p).project(cam);
  return { x: ((s.x + 1) / 2) * w, y: ((1 - s.y) / 2) * h };
}

describe("chapter 01's match camera (the rooftop video's own camera)", () => {
  it("puts the hero's roof spot where the video shows the roof, left of the water tank", () => {
    // Measured on the video frame: the spot projects at (1414, 805) of 1920×1080.
    const at = project(ROOF, 1920, 1080, 0.7);
    expect(at.x).toBeCloseTo(1414, -1);
    expect(at.y).toBeCloseTo(805, -1);
  });

  it("at the video's own shape, uses its lens and its aim", () => {
    const v = matchView(MATCH_CH1, ROOF, 1920, 1080, 0.7);
    expect(v.fov).toBeCloseTo(MATCH_CH1.vfov, 5);
    const f = new THREE.Vector3(...MATCH_CH1.target).sub(new THREE.Vector3(...MATCH_CH1.pos)).normalize();
    const g = new THREE.Vector3(...v.target).sub(new THREE.Vector3(...v.pos)).normalize();
    expect(f.dot(g)).toBeCloseTo(1, 6);
  });

  it("follows the picture's crop: on a narrower screen the spot stays on the same piece of roof", () => {
    // 1440×900: the video covers at 1600×900, shifted left by (1600 - 1440) × 0.7 = 112 px.
    const at = project(ROOF, 1440, 900, 0.7);
    expect(at.x).toBeCloseTo(1414 * (900 / 1080) - 112, -1);
    expect(at.y).toBeCloseTo(805 * (900 / 1080), -1);
  });

  it("on a wider screen (the picture cropped top and bottom) narrows the lens", () => {
    expect(matchView(MATCH_CH1, ROOF, 2400, 900, 0.7).fov).toBeLessThan(MATCH_CH1.vfov);
  });

  it("holds through the intro and chapter 01, and lets go as chapter 02 begins", () => {
    expect(matchWeight(0)).toBe(1);
    expect(matchWeight(INTRO_SPAN + 0.1)).toBe(1);
    expect(matchWeight(INTRO_SPAN + 0.35)).toBeGreaterThan(0);
    expect(matchWeight(INTRO_SPAN + 0.35)).toBeLessThan(1);
    expect(matchWeight(INTRO_SPAN + 0.6)).toBe(0);
    expect(matchWeight(INTRO_SPAN + 3)).toBe(0);
  });
});

describe("chapter 02's match camera (the street video, looking down the brick face)", () => {
  const FACE = ROOF_SIZE / 2 + 0.3;
  const TOP: [number, number, number] = [0, 46, FACE];

  it("puts the start of the crawl high on the facade and its end low, where the video shows the brick", () => {
    // Measured on the video frame (1920×1080): the path from (324, 70) down to (508, 734).
    const a = project(TOP, 1920, 1080, 0.3, MATCH_CH2, TOP);
    expect(a.x).toBeCloseTo(324, -1);
    expect(a.y).toBeCloseTo(70, -1);
    const b = project([0, 33, FACE], 1920, 1080, 0.3, MATCH_CH2, TOP);
    expect(b.x).toBeCloseTo(508, -1);
    expect(b.y).toBeCloseTo(734, -1);
  });
});

describe("matchAt: which video camera holds, and how much", () => {
  it("chapter 01's through the intro, none in the corner turn, chapter 02's down the wall, none by the lab", () => {
    expect(matchAt(1)?.cam).toBe(MATCH_CH1);
    expect(matchAt(INTRO_SPAN + 0.6)).toBeNull();
    expect(matchAt(INTRO_SPAN + 1.5)?.cam).toBe(MATCH_CH2);
    expect(matchAt(INTRO_SPAN + 1.5)?.w).toBe(1);
    expect(matchAt(INTRO_SPAN + 2.4)).toBeNull();
  });
});

describe("match focus", () => {
  it("follows each video's crop focus from the media manifest", async () => {
    const manifest = (await import("../city2.json")).default;
    expect(matchAt(1)!.focus).toBe(manifest.chapters[0].focus);
    expect(matchAt(INTRO_SPAN + 1.5)!.focus).toBe(manifest.chapters[1].focus);
  });
});

describe("chapter 05 match", () => {
  const I = INTRO_SPAN;
  it("holds the storm video's camera through chapter 05, after the cut from the multiverse and until the swing away", () => {
    expect(matchAt(I + 5.2)).toBeNull();
    expect(matchAt(I + 5.45)?.cam).toBe(MATCH_CH5);
    expect(matchAt(I + 6.5)).toMatchObject({ cam: MATCH_CH5, w: 1, focus: 0.3 });
    expect(matchAt(I + 7.6)).toBeNull();
  });
  it("stands the hero on the camera's own ledge, in the foreground: feet just under the frame, head in it, clear of the right edge's wall", () => {
    const feet = project([0, 60, 0], 1920, 1080, 0.3, MATCH_CH5);
    const head = project([0, 61.7, 0], 1920, 1080, 0.3, MATCH_CH5);
    expect(feet.y).toBeGreaterThan(1080);
    expect(head.y).toBeGreaterThan(0);
    expect(head.y).toBeLessThan(1080);
    expect(head.x).toBeGreaterThan(500);
    expect(head.x).toBeLessThan(1500);
  });
});
