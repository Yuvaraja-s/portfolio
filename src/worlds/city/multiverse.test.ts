import { describe, expect, it } from "vitest";
import { projects } from "../../data/resume";
import { MULTIVERSE_ORIGIN } from "./choreography";
import { focusInProjects, listFocus, visitView, visitWeight, worldFor } from "./multiverse";

const SHAPES = ["tower", "ring", "shard", "orbit"];

describe("worldFor", () => {
  it("is deterministic", () => {
    projects.forEach((p, i) => expect(worldFor(p, i)).toEqual(worldFor({ ...p }, i)));
  });

  it("gives every project a structure", () => {
    const worlds = projects.map(worldFor);
    expect(worlds).toHaveLength(projects.length);
    for (const w of worlds) {
      expect(SHAPES).toContain(w.shape);
      expect(w.pos).toHaveLength(3);
      w.pos.forEach((v) => expect(Number.isFinite(v)).toBe(true));
    }
  });

  it("keeps structures at least 18 m apart", () => {
    const worlds = projects.map(worldFor);
    for (let a = 0; a < worlds.length; a++)
      for (let b = a + 1; b < worlds.length; b++) {
        const [x, y, z] = worlds[a].pos;
        const [u, v, w] = worlds[b].pos;
        expect(Math.hypot(x - u, y - v, z - w)).toBeGreaterThanOrEqual(18);
      }
  });

  it("takes its colour from the project's accent", () => {
    projects.forEach((p, i) => expect(worldFor(p, i).color).toBe(p.accent));
  });

  it("uses more than one shape across the list", () => {
    expect(new Set(projects.map((p, i) => worldFor(p, i).shape)).size).toBeGreaterThan(1);
  });
});

const WORLDS = projects.map(worldFor);
const abs = (p: [number, number, number]) => p.map((v, k) => v + MULTIVERSE_ORIGIN[k]);
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("visitView", () => {
  const sub = (a: number[], b: number[]) => a.map((v, k) => v - b[k]);
  const unit = (a: number[]) => a.map((v) => v / Math.hypot(...a));
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Where structure i sits in the view: degrees off the line of sight, and to the right (+) or left (-) of it. */
  const placeIn = (v: { pos: number[]; target: number[] }, at: number[]) => {
    const fwd = unit(sub(v.target, v.pos)), to = unit(sub(at, v.pos));
    const right = unit([-fwd[2], 0, fwd[0]]);
    return { off: (Math.acos(Math.min(1, dot(fwd, to))) * 180) / Math.PI, side: dot(to, right) };
  };

  it("looks straight at structure i from in front of it at a whole focus (no lean: portrait screens)", () => {
    WORLDS.forEach((w, i) => {
      const v = visitView(i, WORLDS);
      const at = abs(w.pos);
      expect(dist(v.target, at)).toBeLessThan(2);
      expect(v.pos[2]).toBeGreaterThan(at[2] + 10); // in front: the corridor runs away down -z
      expect(dist(v.pos, at)).toBeGreaterThan(12);
      expect(dist(v.pos, at)).toBeLessThan(24);
    });
  });

  it("with a full lean (wide screens) frames structure i right of centre, clear of the list's copy", () => {
    WORLDS.forEach((w, i) => {
      const v = visitView(i, WORLDS, 1);
      const at = abs(w.pos);
      const { off, side } = placeIn(v, at);
      expect(side).toBeGreaterThan(0);
      expect(off).toBeGreaterThan(10);
      expect(off).toBeLessThan(26);
      expect(dist(v.pos, at)).toBeGreaterThan(12);
      expect(dist(v.pos, at)).toBeLessThan(24);
    });
  });

  it("moves continuously between two structures", () => {
    const a = visitView(2, WORLDS), b = visitView(3, WORLDS), mid = visitView(2.5, WORLDS);
    for (let k = 0; k < 3; k++) expect(mid.pos[k]).toBeCloseTo((a.pos[k] + b.pos[k]) / 2, 5);
    const near = visitView(2.001, WORLDS);
    expect(dist(near.pos, a.pos)).toBeLessThan(0.01);
  });

  it("past the last structure pulls up to an overview above them all", () => {
    const n = WORLDS.length;
    const o = visitView(n, WORLDS);
    const top = Math.max(...WORLDS.map((w) => abs(w.pos)[1]));
    expect(o.pos[1]).toBeGreaterThan(top + 15);
    expect(o.pos[2]).toBeGreaterThan(Math.max(...WORLDS.map((w) => abs(w.pos)[2])));
    expect(visitView(n + 5, WORLDS)).toEqual(o);
    expect(visitView(-3, WORLDS)).toEqual(visitView(0, WORLDS));
  });
});

describe("visitWeight", () => {
  it("is 0 outside the multiverse's stretch of the timeline", () => {
    for (const s of [0, 3, 4.84, 5.4, 6, 8]) expect(visitWeight(s)).toBe(0);
  });
  it("is 1 while chapter 04 holds the screen", () => {
    expect(visitWeight(5)).toBe(1);
  });
  it("eases in after the portal and out towards the exit", () => {
    expect(visitWeight(4.9)).toBeGreaterThan(0);
    expect(visitWeight(4.9)).toBeLessThan(visitWeight(4.95));
    expect(visitWeight(5.2)).toBeGreaterThan(0);
    expect(visitWeight(5.2)).toBeLessThan(1);
    expect(visitWeight(5.3)).toBeLessThan(visitWeight(5.2));
  });
});

describe("listFocus", () => {
  const rows = [0, 1, 2, 3].map((i) => ({ top: 100 + i * 200, height: 160 }));
  // Row centres: 180, 380, 580, 780.
  it("is the row whose centre is at the probe", () => {
    expect(listFocus(rows, 180)).toBe(0);
    expect(listFocus(rows, 580)).toBe(2);
  });
  it("is fractional between two rows", () => {
    expect(listFocus(rows, 480)).toBeCloseTo(1.5, 5);
  });
  it("is 0 above the list", () => {
    expect(listFocus(rows, -400)).toBe(0);
  });
  it("runs on to rows.length (the overview) past the last row", () => {
    expect(listFocus(rows, 5000)).toBe(4);
    const past = listFocus(rows, 880);
    expect(past).toBeGreaterThan(3);
    expect(past).toBeLessThan(4);
  });
  it("is 0 for an empty list", () => {
    expect(listFocus([], 300)).toBe(0);
  });
});

describe("focusInProjects", () => {
  it("is the row's own index when every project is listed", () => {
    const all = [0, 1, 2, 3, 4];
    expect(focusInProjects(0, all, 5)).toBe(0);
    expect(focusInProjects(2.5, all, 5)).toBe(2.5);
    expect(focusInProjects(5, all, 5)).toBe(5);
  });
  it("maps a filtered list's rows onto the projects they show", () => {
    const some = [6, 7, 9];
    expect(focusInProjects(0, some, 11)).toBe(6);
    expect(focusInProjects(1.5, some, 11)).toBe(8);
    expect(focusInProjects(2, some, 11)).toBe(9);
  });
  it("runs from the last listed project on to the overview past the list", () => {
    const some = [6, 7, 9];
    expect(focusInProjects(3, some, 11)).toBe(11);
    expect(focusInProjects(2.5, some, 11)).toBe(10);
  });
  it("is the overview for an empty list", () => {
    expect(focusInProjects(0, [], 11)).toBe(11);
  });
});
