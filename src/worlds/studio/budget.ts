// Byte budgets for public/studio (node-only; used by budget.test.ts).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const BUDGET = { film1280: 9e6, phonePoster: 120e3, bust: 2.5e6, portrait: 2.4e6 };

const size = (p: string) => (existsSync(p) ? statSync(p).size : 0);
const dirSize = (d: string) =>
  existsSync(d) ? readdirSync(d).reduce((n, f) => n + statSync(join(d, f)).size, 0) : 0;

/** One line per asset over its budget, "path: bytes > limit". */
export function budgetFindings(dir: string): string[] {
  const out: string[] = [];
  const over = (rel: string, bytes: number, limit: number) => {
    if (bytes > limit) out.push(`${rel}: ${bytes} > ${limit}`);
  };
  const manifest = join(dir, "films.json");
  const films: { name: string }[] = existsSync(manifest)
    ? JSON.parse(readFileSync(manifest, "utf8")).films ?? []
    : [];
  for (const { name } of films) {
    over(`${name}/1280`, dirSize(join(dir, name, "1280")), BUDGET.film1280);
    over(`${name}/poster-720.webp`, size(join(dir, name, "poster-720.webp")), BUDGET.phonePoster);
  }
  over("bust.glb", size(join(dir, "bust.glb")), BUDGET.bust);
  over("portrait.bin", size(join(dir, "portrait.bin")), BUDGET.portrait);
  return out;
}
