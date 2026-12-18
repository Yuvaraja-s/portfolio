// Byte budgets for the studio assets (plan Task 13). Checks whatever is in
// public/studio: films that are not generated yet are simply not there.
import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { budgetFindings, BUDGET } from "./budget";

const PUBLIC_STUDIO = join(process.cwd(), "public/studio");

describe("studio asset budgets", () => {
  it("public/studio is within budget", () => {
    expect(budgetFindings(PUBLIC_STUDIO)).toEqual([]);
  });

  it("flags a film whose 1280 set is over 9 MB, a heavy phone poster, a heavy bust and portrait", () => {
    const dir = mkdtempSync(join(tmpdir(), "budget-"));
    mkdirSync(join(dir, "walk", "1280"), { recursive: true });
    writeFileSync(join(dir, "walk", "1280", "000.webp"), new Uint8Array(BUDGET.film1280 + 1));
    writeFileSync(join(dir, "walk", "poster-720.webp"), new Uint8Array(BUDGET.phonePoster + 1));
    writeFileSync(join(dir, "bust.glb"), new Uint8Array(BUDGET.bust + 1));
    writeFileSync(join(dir, "portrait.bin"), new Uint8Array(BUDGET.portrait + 1));
    writeFileSync(join(dir, "films.json"), JSON.stringify({ films: [{ name: "walk" }] }));
    expect(budgetFindings(dir).map((f) => f.split(":")[0])).toEqual([
      "walk/1280",
      "walk/poster-720.webp",
      "bust.glb",
      "portrait.bin",
    ]);
  });

  it("passes an in-budget film", () => {
    const dir = mkdtempSync(join(tmpdir(), "budget-"));
    mkdirSync(join(dir, "walk", "1280"), { recursive: true });
    writeFileSync(join(dir, "walk", "1280", "000.webp"), new Uint8Array(1000));
    writeFileSync(join(dir, "walk", "poster-720.webp"), new Uint8Array(1000));
    writeFileSync(join(dir, "films.json"), JSON.stringify({ films: [{ name: "walk" }] }));
    expect(budgetFindings(dir)).toEqual([]);
  });

  it("the stand-in limits are the plan's", () => {
    expect(BUDGET).toEqual({ film1280: 9e6, phonePoster: 120e3, bust: 2.5e6, portrait: 2.4e6 });
  });
});
