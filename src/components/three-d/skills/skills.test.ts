import { describe, expect, it } from "vitest";
import { createField, layerCells, poke, raise, stepField } from "./field";
import { activeLayer, bustOut, layerKey, pressKey, stepKey, tilt, type Key } from "./keys";

const run = (f: ReturnType<typeof createField>, secs: number, each?: () => void) => {
  for (let i = 0; i < Math.round(secs * 60); i++) {
    stepField(f, 1 / 60);
    each?.();
  }
};

describe("block field", () => {
  it("poke spreads", () => {
    const f = createField(12, 12);
    poke(f, 6, 6, 4);
    run(f, 5 / 60);
    expect(Math.abs(f.h[6 * 12 + 9])).toBeGreaterThan(0);
  });
  it("springy", () => {
    const f = createField(12, 12);
    poke(f, 6, 6, 4);
    let dipped = false;
    run(f, 2, () => { if (f.h[6 * 12 + 6] < 0) dipped = true; });
    expect(dipped).toBe(true);
  });
  it("settles", () => {
    const f = createField(12, 12);
    poke(f, 6, 6, 4);
    run(f, 8);
    for (const h of f.h) expect(Math.abs(h)).toBeLessThan(0.01);
  });
  it("raise settles", () => {
    const f = createField(12, 12);
    const cells = layerCells(5, 12, 12);
    raise(f, cells);
    run(f, 6);
    f.h.forEach((h, i) => expect(Math.abs(h - (cells.includes(i) ? 1 : 0))).toBeLessThan(0.02));
  });
  it("layerCells are distinct and in range", () => {
    const cells = layerCells(9, 16, 10);
    expect(cells).toHaveLength(9);
    expect(new Set(cells).size).toBe(9);
    for (const c of cells) expect(c >= 0 && c < 160).toBe(true);
  });
  it("resize keeps finite", () => {
    const a = createField(12, 12);
    raise(a, layerCells(6, 12, 12));
    poke(a, 3, 3, 6);
    run(a, 0.5);
    const b = createField(8, 14);
    raise(b, layerCells(6, 8, 14));
    poke(b, 7, 13, 6);
    run(b, 2);
    for (const h of b.h) expect(Number.isFinite(h)).toBe(true);
  });
});

describe("keys", () => {
  it("key press returns", () => {
    const k: Key = { press: 0, vel: 0 };
    pressKey(k);
    let t = 0, dipped = false;
    while (t < 0.6) {
      stepKey(k, 1 / 120);
      t += 1 / 120;
      if (t <= 0.05 && k.press < 0) dipped = true;
    }
    expect(dipped).toBe(true);
    expect(Math.abs(k.press)).toBeLessThan(0.005);
  });
  it("tilt turns toward the pointer and clamps", () => {
    const rect = { x: 0, y: 0, w: 100, h: 100 };
    const far = tilt(5000, -5000, rect);
    expect(Math.abs(far.rx)).toBeCloseTo(0.45);
    expect(Math.abs(far.ry)).toBeCloseTo(0.45);
    expect(tilt(50, 50, rect)).toEqual({ rx: 0, ry: 0 });
    expect(tilt(90, 50, rect).ry).toBeGreaterThan(0);
  });
  it("layer keys", () => {
    expect(layerKey(0, "ArrowLeft", 6)).toBe(5);
    expect(layerKey(5, "ArrowRight", 6)).toBe(0);
    expect(layerKey(2, "x", 6)).toBe(2);
  });
  it("activeLayer follows a press until the scroll moves on", () => {
    expect(activeLayer(2, { layer: 4, at: 2 })).toBe(4);
    expect(activeLayer(3, { layer: 4, at: 2 })).toBe(3);
    expect(activeLayer(3, null)).toBe(3);
  });
  it("bustOut", () => {
    expect(bustOut(0.1)).toBe(0);
    expect(bustOut(0.3)).toBe(1);
  });
});
