import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assetUrl, CITY_ASSETS } from "./assets";

const dir = join(process.cwd(), "public", "city");
const size = (file: string) => statSync(join(dir, file)).size;
const total = (sets: string[]) => CITY_ASSETS.filter((a) => sets.includes(a.set)).reduce((n, a) => n + size(a.file), 0);

describe("CITY_ASSETS", () => {
  it("lists files that exist under public/city", () => {
    const missing = CITY_ASSETS.filter((a) => !existsSync(join(dir, a.file))).map((a) => a.file);
    expect(missing).toEqual([]);
  });

  it("has models, textures and an HDRI", () => {
    for (const kind of ["model", "texture", "hdri"]) expect(CITY_ASSETS.some((a) => a.kind === kind)).toBe(true);
  });

  it("stays inside the download budgets", () => {
    expect(total(["desktop", "both"])).toBeLessThanOrEqual(4_500_000);
    expect(total(["phone", "both"])).toBeLessThanOrEqual(2_000_000);
  });

  it("gives each device one file per key", () => {
    for (const device of ["desktop", "phone"]) {
      const keys = CITY_ASSETS.filter((a) => a.set === device || a.set === "both").map((a) => a.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
    // Phones may skip pieces (no rooftop props on the LOW tier) but never have one desktop lacks.
    const desktop = new Set(CITY_ASSETS.filter((a) => a.set !== "phone").map((a) => a.key));
    expect(CITY_ASSETS.filter((a) => a.set === "phone" && !desktop.has(a.key))).toEqual([]);
  });

  it("credits every source", () => {
    const credits = readFileSync(join(dir, "CREDITS.md"), "utf8");
    const uncredited = [...new Set(CITY_ASSETS.map((a) => a.source))].filter((s) => !credits.includes(s));
    expect(uncredited).toEqual([]);
  });
});

describe("assetUrl", () => {
  it("picks the device's file under the site's base", () => {
    const m = CITY_ASSETS.find((a) => a.set === "phone")!;
    const d = CITY_ASSETS.find((a) => a.set === "desktop" && a.key === m.key)!;
    expect(assetUrl(m.key, true)).toBe(`${import.meta.env.BASE_URL}city/${m.file}`);
    expect(assetUrl(m.key, false)).toBe(`${import.meta.env.BASE_URL}city/${d.file}`);
    expect(() => assetUrl("no-such-asset", false)).toThrow();
  });
});
