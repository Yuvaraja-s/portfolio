import { services, stackLayers } from "../../../data/resume";

/** A typographic poster drawn in code: copy from the site's own data, colours from its palette. */
export type PosterSpec = { title: string; kicker: string; bg: string; fg: string; layout: "stack" | "split" | "giant" | "grid" };

const INK = "#0b0c0f";
const INK2 = "#16181d";
const SLATE = "#2a2e37";
const SLATE2 = "#3a3f4a";
const MIST2 = "#d9dee6";
const PLAT = "#f2f4f7";
const MIST = "#a3acb9";
const LIME = "#d4fd61"; // the site accent (owner palette): text on it is black

/** Background / text pairs, alternating dark and light so neighbours differ. */
const PAIRS: [string, string][] = [
  [INK, PLAT],
  [LIME, INK],
  [MIST2, INK2],
  [SLATE, PLAT],
  [INK, LIME],
  [INK2, LIME],
  [MIST, INK],
  [SLATE2, MIST2],
];
const LAYOUTS: PosterSpec["layout"][] = ["stack", "split", "giant", "grid"];

/** Services and stack layers, interleaved: a title and a line of its own tags or skills. */
const SOURCES: { title: string; kicker: string }[] = services.flatMap((sv, i) => {
  const layer = stackLayers[i % stackLayers.length];
  return [
    { title: sv.title, kicker: sv.tags.join(" · ") },
    { title: layer.label, kicker: layer.skills.slice(0, 3).join(" · ") },
  ];
});

const mod = (i: number, n: number) => ((i % n) + n) % n;

/** How many different posters there are before they repeat. */
export const POSTER_COUNT = SOURCES.length;

export function posterSpec(i: number): PosterSpec {
  const src = SOURCES[mod(i, SOURCES.length)];
  const [bg, fg] = PAIRS[mod(i, PAIRS.length)];
  return { title: src.title, kicker: src.kicker, bg, fg, layout: LAYOUTS[mod(i, LAYOUTS.length)] };
}

export const POSTER_FONTS = {
  display: '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
};

/** Wait (briefly) for the poster fonts so the first drawing is not in a fallback face. */
export function posterFontsReady(timeout = 1500): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  const load = Promise.all([
    document.fonts.load(`700 64px ${POSTER_FONTS.display}`),
    document.fonts.load(`500 24px ${POSTER_FONTS.mono}`),
  ]).then(() => undefined);
  return Promise.race([load, new Promise<void>((r) => setTimeout(r, timeout))]).catch(() => undefined);
}

function accentFor({ bg, fg }: PosterSpec) {
  if (bg === LIME) return fg;
  if (fg === LIME) return PLAT;
  return LIME;
}

function spacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest size (≤ maxPx) at which `text` fits maxW in at most maxLines lines. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number, minPx: number, maxPx: number, weight = 700) {
  let px = maxPx;
  for (;;) {
    ctx.font = `${weight} ${px}px ${POSTER_FONTS.display}`;
    const lines = wrap(ctx, text, maxW);
    if ((lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) || px <= minPx) return { px, lines };
    px = Math.max(minPx, px * 0.95);
  }
}

function kicker(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, u: number, color: string, align: CanvasTextAlign = "left") {
  ctx.font = `500 ${3.4 * u}px ${POSTER_FONTS.mono}`;
  spacing(ctx, 0.3 * u);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.78;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text.toUpperCase(), x, y);
  ctx.globalAlpha = 1;
  spacing(ctx, 0);
}

function lines(ctx: CanvasRenderingContext2D, ls: string[], x: number, top: number, px: number, color: string, leading = 0.95) {
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  spacing(ctx, -0.02 * px);
  ls.forEach((l, i) => ctx.fillText(l, x, top + px * 0.8 + i * px * leading));
  spacing(ctx, 0);
  return top + px * 0.8 + (ls.length - 1) * px * leading;
}

/** Draw the poster for `spec` into the w × h area at the context's origin. */
export function drawPoster(ctx: CanvasRenderingContext2D, spec: PosterSpec, w: number, h: number): void {
  const u = w / 100;
  const m = 7 * u;
  const accent = accentFor(spec);
  const hair = Math.max(1, 0.22 * u);
  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, w, h);

  if (spec.layout === "stack") {
    kicker(ctx, spec.kicker, m, m + 3 * u, u, spec.fg);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w - m - 2.2 * u, m + 1.9 * u, 2.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = spec.fg;
    ctx.fillRect(m, m + 7 * u, w - 2 * m, hair);
    ctx.globalAlpha = 1;
    const t = fit(ctx, spec.title, w - 2 * m, 4, 8 * u, 21 * u);
    const top = h - m - (t.px * 0.8 + (t.lines.length - 1) * t.px * 0.95);
    lines(ctx, t.lines, m, top - t.px * 0.2, t.px, spec.fg);
  } else if (spec.layout === "split") {
    const cut = h * 0.56;
    ctx.fillStyle = spec.fg;
    ctx.fillRect(0, 0, w, cut);
    const initials = spec.title
      .split(/[\s,&-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((wd) => wd[0].toUpperCase())
      .join("");
    const ip = fit(ctx, initials, w - 2 * m, 1, 10 * u, cut * 0.78);
    ctx.fillStyle = spec.bg;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    spacing(ctx, -0.04 * ip.px);
    ctx.fillText(initials, m - 0.04 * ip.px, cut - m * 0.9);
    spacing(ctx, 0);
    ctx.fillStyle = accent;
    ctx.fillRect(m, cut + 5 * u, 16 * u, 1.4 * u);
    const t = fit(ctx, spec.title, w - 2 * m, 3, 6 * u, 11 * u);
    lines(ctx, t.lines, m, cut + 10 * u, t.px, spec.fg, 1.02);
    kicker(ctx, spec.kicker, m, h - m, u, spec.fg);
  } else if (spec.layout === "giant") {
    const letter = spec.title[0].toUpperCase();
    ctx.font = `700 ${h * 0.95}px ${POSTER_FONTS.display}`;
    ctx.fillStyle = accent;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(letter, w + 9 * u, h * 0.86);
    kicker(ctx, spec.kicker, m, m + 3 * u, u, spec.fg);
    const t = fit(ctx, spec.title, w - 2 * m, 3, 7 * u, 13 * u);
    const top = h - m - (t.px * 0.8 + (t.lines.length - 1) * t.px * 0.95);
    lines(ctx, t.lines, m, top - t.px * 0.2, t.px, spec.fg);
  } else {
    const cols = 4;
    const rows = 6;
    const cw = (w - 2 * m) / cols;
    const rh = (h - 2 * m) / rows;
    ctx.fillStyle = accent;
    ctx.fillRect(m + (spec.title.length % cols) * cw, m, cw, rh);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = spec.fg;
    for (let c = 0; c <= cols; c++) ctx.fillRect(m + c * cw - hair / 2, m, hair, h - 2 * m);
    for (let r = 0; r <= rows; r++) ctx.fillRect(m, m + r * rh - hair / 2, w - 2 * m, hair);
    ctx.globalAlpha = 1;
    const t = fit(ctx, spec.title, w - 2 * m - 3 * u, 3, 7 * u, 14 * u);
    lines(ctx, t.lines, m + 1.5 * u, m + 2 * rh + 1.5 * u, t.px, spec.fg);
    kicker(ctx, spec.kicker, w - m - 1.5 * u, h - m - 2 * u, u, spec.fg, "right");
  }
}
