import { describe, expect, it, vi } from "vitest";

vi.mock("./studio/StudioWorld", () => ({ default: () => "studio-world" }));
vi.mock("./studio/StudioStill", () => ({ default: () => "studio-still" }));

import { SCENES, entryFor, layers, viewFor } from "./WorldHost";

type LazyInternals = { _payload: { _result: () => Promise<{ default: unknown }> } };
const load = (c: unknown) => (c as LazyInternals)._payload._result();

describe("WorldHost with the studio", () => {
  it("lazy-loads StudioWorld as the studio's scene", async () => {
    const mod = await load(entryFor("studio").scene);
    expect((mod.default as () => string)()).toBe("studio-world");
  });
  it("draws StudioStill when motion is reduced (or WebGL is missing or lost)", async () => {
    const view = viewFor(entryFor("studio"), true);
    expect(view).toBe(SCENES.studio!.backdrop);
    const mod = await load(view);
    expect((mod.default as () => string)()).toBe("studio-still");
    expect(viewFor(entryFor("studio"), false)).toBe(SCENES.studio!.scene);
  });
  it("has its own HUD: the reticle alone, none of the city's corner readouts", async () => {
    expect(entryFor("studio").hud).not.toBe(SCENES.city!.hud);
    const mod = await load(entryFor("studio").hud);
    const src = String(mod.default);
    expect(src).not.toMatch(/NEW YORK CITY|SCENE STATUS|WEB SHOOTER/);
  });
  it("never puts the city's chapter pictures under the studio", () => {
    expect(layers({ still: false, media: true, world: "studio" }).media).toBe(false);
    expect(layers({ still: false, media: true, world: "city" }).media).toBe(true);
  });
});
