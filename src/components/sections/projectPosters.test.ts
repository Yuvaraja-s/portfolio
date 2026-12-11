import { describe, expect, it } from "vitest";
import { projects } from "../../data/resume";
import { drawProjectPoster, projectPosterUrl } from "./projectPosters";

/** A 2D context that draws nothing and records every string written with fillText. */
function recorder() {
  const texts: string[] = [];
  let px = 10;
  const grad = { addColorStop() {} };
  const ctx = new Proxy(
    {
      fillText: (t: string) => void texts.push(t),
      measureText: (t: string) => ({ width: t.length * px * 0.55 }),
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
    } as Record<string, unknown>,
    {
      get: (o, k) => (k in o ? o[k as string] : () => {}),
      set: (o, k, v) => {
        if (k === "font") px = parseFloat(/(\d+(\.\d+)?)px/.exec(String(v))?.[1] ?? "10");
        o[k as string] = v;
        return true;
      },
    },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

describe("drawProjectPoster", () => {
  it("writes the project's title, period and stack", () => {
    projects.forEach((p, i) => {
      const { ctx, texts } = recorder();
      drawProjectPoster(ctx, p, i, 960, 540);
      const all = texts.join(" ");
      for (const word of p.title.split(/\s+/)) expect(all).toContain(word);
      expect(all).toContain(p.period);
      for (const tool of p.stack.slice(0, 6)) expect(texts).toContain(tool);
      expect(texts).toContain(String(i + 1).padStart(2, "0"));
    });
  });

  it("writes nothing that is not in the project's own data", () => {
    projects.forEach((p, i) => {
      const { ctx, texts } = recorder();
      drawProjectPoster(ctx, p, i, 960, 540);
      const source = [p.title, p.period, p.kind === "professional" ? "PRODUCTION" : "OPEN SOURCE", ...p.stack].join(" | ").toUpperCase();
      for (const t of texts) {
        if (/^\d\d$/.test(t) || /^\+\d+ MORE$/.test(t)) continue;
        for (const part of t.split(" · ")) expect(source).toContain(part.toUpperCase());
      }
    });
  });
});

describe("projectPosterUrl", () => {
  it("is empty where there is no 2D canvas (no DOM)", () => {
    expect(projectPosterUrl(projects[0])).toBe("");
  });
});
