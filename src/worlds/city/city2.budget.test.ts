import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import manifest from "./city2.json";

const DIR = fileURLToPath(new URL("../../../public/city2/", import.meta.url));
const size = (f: string) => statSync(join(DIR, f)).size;

describe("city2 pictures on disk", () => {
  it("has every still the manifest promises", () => {
    for (const c of manifest.chapters)
      for (const w of manifest.widths)
        for (const ext of ["avif", "webp"]) expect(existsSync(join(DIR, `ch${c.n}-${w}.${ext}`)), `ch${c.n}-${w}.${ext}`).toBe(true);
  });

  it("stays inside the budgets", () => {
    const files = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const c of manifest.chapters) expect(size(`ch${c.n}-1920.avif`)).toBeLessThanOrEqual(250_000);
    const phone = manifest.chapters.reduce((a, c) => a + size(`ch${c.n}-828.avif`), 0);
    expect(phone).toBeLessThanOrEqual(2_000_000);
    const desktop = manifest.chapters.reduce((a, c) => {
      const vids = ["mp4", "webm"].filter((e) => files.includes(`ch${c.n}.${e}`)).map((e) => size(`ch${c.n}.${e}`));
      return a + size(`ch${c.n}-1920.avif`) + Math.max(0, ...vids);
    }, 0);
    expect(desktop).toBeLessThanOrEqual(12_000_000);
  });
});
