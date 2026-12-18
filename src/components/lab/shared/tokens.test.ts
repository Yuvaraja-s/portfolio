import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LAB = join(process.cwd(), "src", "components", "lab");
const read = (p: string) => readFileSync(p, "utf8");
function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p, ext) : ext.test(n) ? [p] : [];
  });
}
/** Custom properties a block of CSS declares: name → value. */
function declared(css: string, selector: string): Record<string, string> {
  const at = css.indexOf(selector + " {");
  expect(at, `${selector} block`).toBeGreaterThanOrEqual(0);
  const body = css.slice(at, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/(--c-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

/** The lab's palette as it was before it moved onto tokens: these values must not change. */
const LAB_VALUES: Record<string, string> = {
  "--c-red": "#e0213f",
  "--c-red-rgb": "224 33 63",
  "--c-blood": "#b81a33",
  "--c-bone": "#f2f4f7",
  "--c-label": "#e9ecf1",
  "--c-platinum": "#d9dee6",
  "--c-steel": "#a3acb9",
  "--c-graphite": "#11141a",
  "--c-obsidian": "#0b0d10",
  "--c-page": "#0b0c0f",
};

describe("lab palette tokens", () => {
  const css = files(LAB, /\.module\.css$/).map((p) => ({ p, s: read(p) }));
  const root = declared(read(join(LAB, "../../styles/tokens.css")), ":root");
  const lab = declared(read(join(LAB, "shared/labTokens.css")), "[data-lab-root]");

  it("no lab stylesheet spells out a palette colour", () => {
    const hexes = Object.values(LAB_VALUES).filter((v) => v.startsWith("#"));
    for (const { p, s } of css) {
      for (const h of hexes) expect(s.toLowerCase().includes(h), `${p} has ${h}`).toBe(false);
      expect(/rgba\(\s*224,\s*33,\s*63/.test(s), `${p} has the ruby as rgba()`).toBe(false);
    }
  });

  it("every token the lab uses exists on the homepage and in the lab", () => {
    const used = new Set(css.flatMap(({ s }) => [...s.matchAll(/var\((--c-[\w-]+)/g)].map((m) => m[1])));
    expect(used.size).toBeGreaterThan(5);
    for (const v of used) {
      expect(root[v], `${v} on :root`).toBeDefined();
      expect(lab[v], `${v} on [data-lab-root]`).toBeDefined();
    }
  });

  it("the lab keeps its own values; the homepage gets the city's", () => {
    expect(lab).toEqual(LAB_VALUES);
    expect(root["--c-red"]).toBe("#d4fd61");
    expect(root["--c-red-rgb"]).toBe("212 253 97");
    expect(root["--c-obsidian"]).toBe("#0b0b0c");
  });

  it("the lab's page wears the lab tokens", () => {
    expect(read(join(LAB, "LabPage.tsx"))).toMatch(/data-lab-root/);
    expect(read(join(LAB, "LabPage.tsx"))).toMatch(/labTokens\.css/);
  });
});
