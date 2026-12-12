import { describe, expect, it } from "vitest";
import { createCrashLog, previousCrash, type Beat } from "./crashLog";

/** A tiny in-memory Storage. */
function memory(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const beat = (b: Partial<Beat>): string => JSON.stringify({ t: 1, y: 0, chapter: 1, clean: false, lost: [], errors: [], ...b });

describe("previousCrash", () => {
  it("reports a visit that never closed cleanly (Safari killed the tab)", () => {
    expect(previousCrash(beat({ y: 9600, chapter: 4 }))).toMatchObject({ y: 9600, chapter: 4 });
  });
  it("ignores a visit that closed cleanly", () => {
    expect(previousCrash(beat({ clean: true }))).toBeNull();
  });
  it("ignores nothing stored and unreadable data", () => {
    expect(previousCrash(null)).toBeNull();
    expect(previousCrash("{not json")).toBeNull();
  });
});

describe("createCrashLog", () => {
  it("hands back the previous crash, then starts a fresh, unclean record of this visit", () => {
    const s = memory();
    s.setItem("ys-crashlog", beat({ y: 1200, chapter: 2 }));
    const log = createCrashLog(s, () => ({ y: 50, chapter: 1 }), () => 7);
    expect(log.previous).toMatchObject({ y: 1200, chapter: 2 });
    expect(JSON.parse(s.getItem("ys-crashlog")!)).toMatchObject({ t: 7, y: 50, chapter: 1, clean: false });
  });
  it("records where the reader is on every beat, and lost contexts and errors as they happen", () => {
    const s = memory();
    let pos = { y: 0, chapter: 1 };
    const log = createCrashLog(s, () => pos, () => 1);
    pos = { y: 9600, chapter: 4 };
    log.note("lost", "city");
    log.note("error", "TypeError: x");
    log.beat();
    expect(JSON.parse(s.getItem("ys-crashlog")!)).toMatchObject({ y: 9600, chapter: 4, lost: ["city"], errors: ["TypeError: x"] });
  });
  it("marks the visit clean when the page is closed normally", () => {
    const s = memory();
    const log = createCrashLog(s, () => ({ y: 0, chapter: 1 }), () => 1);
    log.close();
    expect(previousCrash(s.getItem("ys-crashlog"))).toBeNull();
  });
  it("keeps at most the last 10 errors", () => {
    const s = memory();
    const log = createCrashLog(s, () => ({ y: 0, chapter: 1 }), () => 1);
    for (let i = 0; i < 15; i++) log.note("error", `e${i}`);
    expect(log.current().errors).toEqual(["e5", "e6", "e7", "e8", "e9", "e10", "e11", "e12", "e13", "e14"]);
  });
});
