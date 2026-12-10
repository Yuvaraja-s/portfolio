import { describe, expect, it, vi } from "vitest";
import { createSlotPool, glPool } from "./glPool";

describe("createSlotPool", () => {
  it("grants at most max slots; a holder keeps its slot; a release frees one", () => {
    const p = createSlotPool(2);
    expect(p.acquire("a")).toBe(true);
    expect(p.acquire("b")).toBe(true);
    expect(p.acquire("c")).toBe(false);
    expect(p.acquire("a")).toBe(true); // already holds a slot
    p.release("a");
    expect(p.acquire("c")).toBe(true);
    expect(p.live().sort()).toEqual(["b", "c"]);
  });

  it("tells subscribers when the live set changes, and stops after unsubscribe", () => {
    const p = createSlotPool(1);
    const fn = vi.fn();
    const off = p.subscribe(fn);
    p.acquire("a");
    p.acquire("b"); // refused: no change
    p.release("b"); // not held: no change
    p.release("a");
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    p.acquire("a");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("the lab pool holds two", () => {
    expect(glPool.acquire("x1")).toBe(true);
    expect(glPool.acquire("x2")).toBe(true);
    expect(glPool.acquire("x3")).toBe(false);
    glPool.release("x1");
    glPool.release("x2");
    expect(glPool.live()).toEqual([]);
  });
});
