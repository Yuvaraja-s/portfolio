import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { INTRO_SPAN } from "../choreography";
import { MATCH_CH1, matchView, matchWeight } from "./match";

const ROOF: [number, number, number] = [0, 60, 0];

/** Where a world point lands on a w×h screen for the view matchView returns. */
function project(p: [number, number, number], w: number, h: number, focus: number) {
  const v = matchView(MATCH_CH1, ROOF, w, h, focus);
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
