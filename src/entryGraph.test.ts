import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname);

/** Static imports and re-exports only: `import("…")` and `import type` stay off the entry chunk. */
const STATIC = /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\s+from\s+)?["']([^"']+)["']/gm;

function resolveLocal(from: string, spec: string): string | null {
  const base = join(dirname(from), spec);
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const f = base + ext;
    if (existsSync(f) && !f.endsWith("/") && /\.(ts|tsx)$/.test(f)) return f;
  }
  return null;
}

/** Every package the entry pulls in statically, with the chain of files that reaches it. */
function staticPackages(entry: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const seen = new Set<string>();
  const walk = (file: string, chain: string[]) => {
    if (seen.has(file)) return;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(STATIC)) {
      const spec = m[1];
      if (spec.startsWith(".")) {
        const next = resolveLocal(file, spec);
        if (next) walk(next, [...chain, next.slice(SRC.length + 1)]);
      } else if (!found.has(spec)) {
        found.set(spec, chain);
      }
    }
  };
  walk(entry, ["main.tsx"]);
  return found;
}

describe("entry chunk", () => {
  it("does not statically reach three.js or the R3F packages", () => {
    const heavy = [...staticPackages(join(SRC, "main.tsx"))].filter(([pkg]) =>
      /^(three|three\/|@react-three\/|postprocessing)/.test(pkg)
    );
    expect(heavy.map(([pkg, chain]) => `${pkg} via ${chain.join(" → ")}`)).toEqual([]);
  });
});
