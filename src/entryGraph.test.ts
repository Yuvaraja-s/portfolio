import { describe, expect, it } from "vitest";

/** Every source file's text, keyed "./path/from/src.tsx". */
const SOURCES = import.meta.glob<string>(["./**/*.ts", "./**/*.tsx"], { query: "?raw", import: "default", eager: true });

/** Static imports and re-exports only: `import("…")` and `import type` stay off the entry chunk. */
const STATIC = /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\s+from\s+)?["']([^"']+)["']/gm;

function resolveLocal(from: string, spec: string): string | null {
  const parts = from.split("/").slice(0, -1);
  for (const seg of spec.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  const base = parts.join("/");
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) if (SOURCES[base + ext] !== undefined) return base + ext;
  return null;
}

/** Every package the entry pulls in statically, with the chain of files that reaches it. */
function staticPackages(entry: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const seen = new Set<string>();
  const walk = (file: string, chain: string[]) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const m of SOURCES[file].matchAll(STATIC)) {
      const spec = m[1];
      if (spec.startsWith(".")) {
        const next = resolveLocal(file, spec);
        if (next) walk(next, [...chain, next.slice(2)]);
      } else if (!found.has(spec)) {
        found.set(spec, chain);
      }
    }
  };
  walk(entry, [entry.slice(2)]);
  return found;
}

describe("entry chunk", () => {
  it("does not statically reach three.js or the R3F packages", () => {
    const heavy = [...staticPackages("./main.tsx")].filter(([pkg]) => /^(three|three\/|@react-three\/|postprocessing)/.test(pkg));
    expect(heavy.map(([pkg, chain]) => `${pkg} via ${chain.join(" → ")}`)).toEqual([]);
  });

  it("walks the real entry (sanity: it reaches react)", () => {
    const pkgs = staticPackages("./main.tsx");
    expect(pkgs.has("react")).toBe(true);
  });
});
