import type { CSSProperties } from "react";
import ShowcaseCard from "../lab/ShowcaseCard/ShowcaseCard";
import CardBookmark, { type BookmarkItem } from "../lab/CardBookmark/CardBookmark";
import CircularSlider from "../lab/CircularSlider/CircularSlider";
import { POSTER_FONTS } from "../lab/shared/posters";
import { services } from "../../data/resume";
import { layerCard, layersTopDown, ringSkills, serviceCard, skillCard, type TechCard } from "./technology";

const C = { obsidian: "#08090c", graphite: "#191b22", red: "#e32636", blood: "#b50920", steel: "#858994", bone: "#f4f1ee" };
const BEBAS = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';

/** A chapter 03 card image: night-black glass, a red number, scan lines and corner marks, and the card's lines from the data. */
export function drawTechCard(ctx: CanvasRenderingContext2D, card: TechCard, w: number, h: number): void {
  const u = w / 100;
  const m = 7 * u;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, C.obsidian);
  bg.addColorStop(1, C.graphite);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // A red bloom low on the right, as if lit by the lab's scanners.
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.95, 0, w * 0.85, h * 0.95, w * 0.9);
  glow.addColorStop(0, "rgba(227, 38, 54, 0.38)");
  glow.addColorStop(1, "rgba(227, 38, 54, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // Grid and scan lines.
  ctx.fillStyle = "rgba(133, 137, 148, 0.10)";
  for (let x = m; x < w - m; x += 10 * u) ctx.fillRect(x, m, 1, h - 2 * m);
  ctx.fillStyle = "rgba(244, 241, 238, 0.035)";
  for (let y = 0; y < h; y += Math.max(3, 0.9 * u)) ctx.fillRect(0, y, w, 1);
  // Corner marks.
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
  // The number, big and red; the kicker beside it.
  const numPx = Math.min(h * 0.24, w * 0.42);
  ctx.font = `${numPx}px ${BEBAS}`;
  ctx.fillStyle = C.red;
  ctx.fillText(card.no, m, m + numPx * 0.86);
  ctx.font = `500 ${3.4 * u}px ${POSTER_FONTS.mono}`;
  ctx.fillStyle = "rgba(244, 241, 238, 0.72)";
  ctx.fillText(card.kicker, m, m + numPx * 0.86 + 7 * u, w - 2 * m);
  // The title (skill cards), fitted to the width.
  let y = m + numPx * 0.86 + 7 * u;
  if (card.title) {
    let px = 13 * u;
    ctx.font = `700 ${px}px ${POSTER_FONTS.display}`;
    while (px > 5 * u && ctx.measureText(card.title).width > w - 2 * m) {
      px -= 0.5 * u;
      ctx.font = `700 ${px}px ${POSTER_FONTS.display}`;
    }
    ctx.fillStyle = C.bone;
    ctx.fillText(card.title, m, h - m - 2 * u);
  }
  // The lines (tags or skills), as a readout.
  ctx.font = `500 ${4.2 * u}px ${POSTER_FONTS.mono}`;
  for (const line of card.lines.slice(0, 10)) {
    y += 6.6 * u;
    if (y > h * 0.5) break; // the face's own title (and its blur) sit below
    ctx.fillStyle = C.red;
    ctx.fillRect(m, y - 2.6 * u, 1.6 * u, 1.6 * u);
    ctx.fillStyle = "rgba(244, 241, 238, 0.8)";
    ctx.fillText(line, m + 4 * u, y, w - 2 * m - 4 * u);
  }
}

/** The card drawn to a JPEG object URL ("" where there is no 2D canvas). */
function cardUrl(card: TechCard, w: number, h: number): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.toBlob) return Promise.resolve("");
  drawTechCard(ctx, card, w, h);
  return new Promise((done) => canvas.toBlob((b) => done(b ? URL.createObjectURL(b) : ""), "image/jpeg", 0.9));
}

const urls = { services: [] as string[], layers: [] as string[], skills: [] as string[] };
let drawn: Promise<void> | null = null;

/** Wait (at most 1.5 s) for the card fonts, then draw every card once for the visit. */
export function ready(): Promise<void> {
  return (drawn ??= (async () => {
    if (document.fonts) {
      const load = Promise.all([
        document.fonts.load(`64px ${BEBAS}`),
        document.fonts.load(`700 64px ${POSTER_FONTS.display}`),
        document.fonts.load(`500 24px ${POSTER_FONTS.mono}`),
      ]);
      await Promise.race([load, new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);
    }
    urls.services = await Promise.all(services.map((_, i) => cardUrl(serviceCard(i), 640, 840)));
    urls.layers = await Promise.all(layersTopDown().map((_, i) => cardUrl(layerCard(i), 420, 600)));
    urls.skills = await Promise.all(ringSkills().map((_, i) => cardUrl(skillCard(i), 600, 338)));
  })());
}

/** The services as tilted holo cards: the title on the face, the copy below, tags and copy in the opened summary. */
export function ServiceCards() {
  return (
    <ul className="tech-services">
      {services.map((sv, i) => {
        const card = serviceCard(i);
        return (
          <li key={sv.key} data-tour={`service-${i}`} className="tech-card" style={{ "--tilt": i % 2 ? "-1" : "1" } as CSSProperties}>
            <ShowcaseCard
              item={{ title: sv.title, kicker: card.kicker, meta: `Service ${card.no} of ${String(services.length).padStart(2, "0")}`, chips: sv.tags, chipsLabel: "Tags", description: sv.copy }}
              image={{ src: urls.services[i] ?? "", caption: sv.copy }}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** The stack: twelve of its skills on a holo ring, then its six layers as bookmark cards that bloom red. */
export function StackCards() {
  const skills = ringSkills();
  const layers: BookmarkItem[] = layersTopDown().map((l, i) => ({
    key: l.key,
    title: l.label,
    tab: `Layer ${layerCard(i).no}`,
    tour: `stack-layer-${l.key}`,
    image: { src: urls.layers[i] ?? "", caption: `${l.blurb}\n${l.skills.join(" · ")}` },
  }));
  return (
    <>
      <div className="tech-ring">
        <CircularSlider label="Skills on the holo ring" items={skills.map((s, i) => ({ src: urls.skills[i] ?? "", caption: s.name }))} />
      </div>
      <div className="tech-layers">
        <CardBookmark items={layers} />
      </div>
    </>
  );
}
