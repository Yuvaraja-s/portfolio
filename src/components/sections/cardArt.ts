import { POSTER_FONTS } from "../lab/shared/posters";

/** The night palette for the cards and posters drawn in code. */
export const C = { obsidian: "#0b0b0c", graphite: "#17181b", red: "#d4fd61", blood: "#093e78", steel: "#858994", bone: "#f4f1ee" };
export const BEBAS = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';
export { POSTER_FONTS };

/** Night-black glass for a card: an obsidian→graphite fall, a red bloom low on the right, a faint grid, scan lines and red corner marks. */
export function paintPanel(ctx: CanvasRenderingContext2D, w: number, h: number, u: number, m: number): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, C.obsidian);
  bg.addColorStop(1, C.graphite);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.95, 0, w * 0.85, h * 0.95, w * 0.9);
  glow.addColorStop(0, "rgba(212, 253, 97, 0.38)");
  glow.addColorStop(1, "rgba(212, 253, 97, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(133, 137, 148, 0.10)";
  for (let x = m; x < w - m; x += 10 * u) ctx.fillRect(x, m, 1, h - 2 * m);
  ctx.fillStyle = "rgba(244, 241, 238, 0.035)";
  for (let y = 0; y < h; y += Math.max(3, 0.9 * u)) ctx.fillRect(0, y, w, 1);
  ctx.strokeStyle = C.red;
  ctx.lineWidth = Math.max(2, 0.6 * u);
  const k = 7 * u;
  for (const [x, y, dx, dy] of [
    [m * 0.6, m * 0.6, 1, 1],
    [w - m * 0.6, m * 0.6, -1, 1],
    [m * 0.6, h - m * 0.6, 1, -1],
    [w - m * 0.6, h - m * 0.6, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * k);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * k, y);
    ctx.stroke();
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/** Wait (at most 1.5 s) for the faces the cards are drawn in. */
export async function cardFontsReady(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const load = Promise.all([
    document.fonts.load(`64px ${BEBAS}`),
    document.fonts.load(`700 64px ${POSTER_FONTS.display}`),
    document.fonts.load(`500 24px ${POSTER_FONTS.mono}`),
  ]);
  await Promise.race([load, new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);
}
