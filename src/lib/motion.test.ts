import { beforeEach, describe, expect, it, vi } from "vitest";

const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  clear: () => mem.clear(),
});

describe("motion store", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("toggles pause and remembers it", async () => {
    const { motion } = await import("./motion");
    expect(motion.get().paused).toBe(false);
    motion.toggle();
    expect(motion.get().paused).toBe(true);
    expect(localStorage.getItem("ys-motion")).toBe("1");
    motion.toggle();
    expect(localStorage.getItem("ys-motion")).toBe("0");
  });

  it("starts paused when the visitor paused it last time", async () => {
    localStorage.setItem("ys-motion", "1");
    const { motion } = await import("./motion");
    expect(motion.get().paused).toBe(true);
  });
});
