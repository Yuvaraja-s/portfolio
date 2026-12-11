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

  it("setCapacity(1) refuses a second holder; a release lets it through", () => {
    const p = createSlotPool(2);
    p.setCapacity(1);
    expect(p.acquire("a")).toBe(true);
    expect(p.acquire("b")).toBe(false);
    p.release("a");
    expect(p.acquire("b")).toBe(true);
  });

  it("lowering capacity never evicts a holder; raising it wakes waiters", () => {
    const p = createSlotPool(2);
    p.acquire("a");
    p.acquire("b");
    p.setCapacity(1);
    expect(p.live().sort()).toEqual(["a", "b"]);
    p.release("a");
    expect(p.acquire("c")).toBe(false); // b alone fills one slot
    const fn = vi.fn();
    p.subscribe(fn);
    p.setCapacity(2);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(p.acquire("c")).toBe(true);
  });

  it("releaseAfter keeps the slot until the delay ends; acquiring again cancels it", () => {
    vi.useFakeTimers();
    try {
      const p = createSlotPool(1);
      p.acquire("a");
      p.releaseAfter("a", 600);
      expect(p.acquire("b")).toBe(false); // the old context may still be alive
      vi.advanceTimersByTime(600);
      expect(p.acquire("b")).toBe(true);
      p.releaseAfter("b", 600);
      expect(p.acquire("b")).toBe(true); // came back before the delay: keeps its slot
      vi.advanceTimersByTime(1000);
      expect(p.live()).toEqual(["b"]);
    } finally {
      vi.useRealTimers();
    }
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
