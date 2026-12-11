import { projects, type Project } from "../../data/resume";
import { BEBAS, C, POSTER_FONTS, cardFontsReady, paintPanel } from "./cardArt";

/** The posters' size: 16:9, as the tunnel's walls and the carousel frame them. */
export const POSTER_W = 800;
export const POSTER_H = 450;
const STACK_LINES = 7;

const kindWord = (p: Project) => (p.kind === "professional" ? "PRODUCTION" : "OPEN SOURCE");

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/**
 * A project's poster, drawn in code from its own data only: its number,
 * period and kind, its stack as a readout, and its title. No screenshots:
 * the site has none of most of this work.
 */
export function drawProjectPoster(ctx: CanvasRenderingContext2D, p: Project, i: number, w: number, h: number): void {
  const u = w / 100;
  const m = 5 * u;
  paintPanel(ctx, w, h, u, m);

  // The number, big and red, with the period and kind under it.
  const numPx = h * 0.36;
  ctx.font = `${numPx}px ${BEBAS}`;
  ctx.fillStyle = C.red;
  ctx.fillText(String(i + 1).padStart(2, "0"), m, m + numPx * 0.86);
  ctx.font = `500 ${2.2 * u}px ${POSTER_FONTS.mono}`;
  ctx.fillStyle = "rgba(244, 241, 238, 0.72)";
  ctx.fillText(`${p.period} · ${kindWord(p)}`, m, m + numPx * 0.86 + 5 * u, w * 0.55 - m);

  // The stack, as a readout down the right.
  const shown = p.stack.length > STACK_LINES ? p.stack.slice(0, STACK_LINES - 1) : p.stack;
  const rows = p.stack.length > shown.length ? [...shown, `+${p.stack.length - shown.length} MORE`] : shown;
  ctx.font = `500 ${2.5 * u}px ${POSTER_FONTS.mono}`;
  const x = w * 0.6;
  rows.forEach((row, k) => {
    const y = m + 3 * u + k * 4.4 * u;
    ctx.fillStyle = C.red;
    ctx.fillRect(x, y - 1.7 * u, 1.1 * u, 1.1 * u);
    ctx.fillStyle = k === shown.length ? "rgba(133, 137, 148, 0.9)" : "rgba(244, 241, 238, 0.82)";
    ctx.fillText(row, x + 2.6 * u, y, w - m - x - 2.6 * u);
  });

  // The title, as large as two lines across the foot allow.
  let px = 7.5 * u;
  let lines: string[] = [];
  for (;;) {
    ctx.font = `700 ${px}px ${POSTER_FONTS.display}`;
    lines = wrap(ctx, p.title, w - 2 * m);
    if (lines.length <= 2 || px <= 4 * u) break;
    px -= 0.25 * u;
  }
  ctx.fillStyle = C.bone;
  lines.forEach((line, k) => ctx.fillText(line, m, h - m - (lines.length - 1 - k) * px * 1.02, w - 2 * m));
}

const urls = new Map<string, string>();

/** A project's poster as a JPEG data URL, drawn once per visit ("" where there is no 2D canvas). */
export function projectPosterUrl(project: Project): string {
  const hit = urls.get(project.key);
  if (hit !== undefined) return hit;
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const i = projects.findIndex((q) => q.key === project.key);
  drawProjectPoster(ctx, project, Math.max(0, i), POSTER_W, POSTER_H);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  urls.set(project.key, url);
  return url;
}

/** Wait (briefly) for the poster faces, so posters drawn after this are not in a fallback face. */
export const postersReady = cardFontsReady;
