import { describe, expect, it } from "vitest";
import { createEscapeStack } from "./escape";

const key = (k: string) => ({ key: k, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });

describe("escape stack", () => {
  it("closes only the most recently opened thing", () => {
    const s = createEscapeStack();
    const closed: string[] = [];
    s.push(() => closed.push("chat"));
    s.push(() => closed.push("ball"));
    s.handle(key("Escape"));
    expect(closed).toEqual(["ball"]);
  });

  it("falls back to the one below once the top is released", () => {
    const s = createEscapeStack();
    const closed: string[] = [];
    s.push(() => closed.push("chat"));
    const release = s.push(() => closed.push("ball"));
    release();
    const e = key("Escape");
    s.handle(e);
    expect(closed).toEqual(["chat"]);
    expect(e.defaultPrevented).toBe(true);
  });

  it("ignores other keys and an empty stack", () => {
    const s = createEscapeStack();
    const closed: string[] = [];
    s.push(() => closed.push("chat"));
    s.handle(key("Enter"));
    expect(closed).toEqual([]);
    const empty = createEscapeStack();
    const e = key("Escape");
    empty.handle(e);
    expect(e.defaultPrevented).toBe(false);
  });
});
