import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { labProjects, labShots, type LabProject, type LabShot } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { bookmarkPath, noiseField } from "./bookmark";
import s from "./CardBookmark.module.css";

/** One bookmark: its title and tab on the card, its image (greyscale until it blooms) and the caption under it. */
export type BookmarkItem = { key: string; title: string; tab: string; image: LabShot; /** A guided-tour stop's id, if the card is one. */ tour?: string };
type Item = BookmarkItem;

const fromProject = (project: LabProject, image: LabShot): Item => ({ key: project.key, title: project.title, tab: KIND[project.kind], image });


const KIND: Record<LabProject["kind"], string> = { professional: "Professional", "open-source": "Open source" };

const DEFAULT_ITEMS: Item[] = [
  fromProject(labProjects[0], labShots[11]),
  fromProject(labProjects[1], labShots[5]),
  fromProject(labProjects[2], labShots[2]),
];

const N = 128; // noise resolution, upscaled (and so softened) onto the card; finer keeps the lime front smooth
const SOFT = 0.07; // half-width of the soft edge, in noise units
const EDGE = 0.06; // half-width of the lime front
const NOTCH_R = 16;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Draw `img` to cover a w × h box (like object-fit: cover, anchored at the top). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  ctx.drawImage(img, (w - dw) / 2, 0, dw, dh);
}

/** One bookmark card. Its colour blooms up through a noise field (a GSAP-tweened threshold) with a lime front. */
function Bookmark({ item, seed, reduced }: { item: Item; seed: number; reduced: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clipId = useId().replace(/:/g, "");
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [on, setOn] = useState(false);
  const st = useRef({ t: 1.1 });
  const parts = useRef<{ img: HTMLImageElement; field: Uint8ClampedArray; mask: HTMLCanvasElement; edge: HTMLCanvasElement; md: ImageData; ed: ImageData } | null>(null);

  // The card's size drives the clip path and the canvas.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const draw = () => {
    const c = canvas.current, p = parts.current;
    if (!c || !p || !p.img.complete || !p.img.naturalWidth) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const t = st.current.t;
    const { field, md, ed } = p;
    for (let i = 0; i < field.length; i++) {
      const v = field[i] / 255;
      md.data[i * 4 + 3] = smoothstep(t - SOFT, t + SOFT, v) * 255;
      ed.data[i * 4 + 3] = Math.max(0, 1 - Math.abs(v - t) / EDGE) * 235;
    }
    p.mask.getContext("2d")!.putImageData(md, 0, 0);
    p.edge.getContext("2d")!.putImageData(ed, 0, 0);
    const { width: w, height: h } = c;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (t >= 1.1) return;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(p.mask, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-in";
    ctx.filter = "saturate(1.35)";
    drawCover(ctx, p.img, w, h);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(p.edge, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  };

  // Noise, offscreen masks and the colour image (motion only).
  useEffect(() => {
    if (reduced) return;
    const mk = () => Object.assign(document.createElement("canvas"), { width: N, height: N });
    const mask = mk(), edge = mk();
    const md = new ImageData(N, N), ed = new ImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      md.data.set([255, 255, 255], i * 4);
      ed.data.set([212, 253, 97], i * 4);
    }
    const img = new Image();
    img.src = item.image.src;
    img.onload = draw;
    parts.current = { img, field: noiseField(N, seed), mask, edge, md, ed };
    return () => {
      img.onload = null;
      parts.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, item.image.src, seed]);

  // Canvas backing size follows the card (DPR ≤ 2); the canvas remounts when reduced motion turns off.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !size.w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(size.w * dpr);
    c.height = Math.round(size.h * dpr);
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, reduced]);

  // The bloom: tween the threshold down to show colour, back up to hide it.
  useEffect(() => {
    if (reduced) return;
    const tw = gsap.to(st.current, on ? { t: -0.1, duration: 1.1, ease: "power1.inOut", onUpdate: draw } : { t: 1.1, duration: 0.6, ease: "power2.in", onUpdate: draw });
    return () => {
      tw.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, reduced]);

  const path = size.w ? bookmarkPath(size.w, size.h, { cx: size.w / 2, r: NOTCH_R }) : "";

  return (
    <figure className={s.item} data-tour={item.tour}>
      <div className={`${s.glow} ${on ? s.glowOn : ""}`}>
        <div
          ref={card}
          className={s.card}
          style={path ? { clipPath: `url(#${clipId})` } : undefined}
          tabIndex={0}
          role="img"
          aria-label={`${item.title}, ${item.tab}`}
          onPointerEnter={(e) => e.pointerType === "mouse" && setOn(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setOn(false)}
          onPointerUp={(e) => e.pointerType !== "mouse" && setOn((v) => !v)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(true)}
          onBlur={() => setOn(false)}
        >
          <img src={item.image.src} alt="" className={s.base} draggable={false} />
          {reduced ? (
            <img src={item.image.src} alt="" className={`${s.colour} ${on ? s.colourOn : ""}`} draggable={false} />
          ) : (
            <canvas ref={canvas} className={s.canvas} aria-hidden />
          )}
          <span className={s.tab}>{item.tab}</span>
          <span className={s.title}>{item.title}</span>
        </div>
        {path && (
          <svg width="0" height="0" className={s.defs} aria-hidden>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <path d={path} />
            </clipPath>
          </svg>
        )}
      </div>
      <figcaption className={s.caption}>{item.image.caption}</figcaption>
    </figure>
  );
}

/** A row of bookmark-shaped project cards; hover, focus or tap one and its colour blooms up through noise. */
export default function CardBookmark({ items = DEFAULT_ITEMS }: { items?: Item[] }) {
  const reduced = useLabReducedMotion();
  return (
    <div data-no-web className={s.root}>
      <div className={s.row}>
        {items.map((item, i) => (
          <Bookmark key={item.key} item={item} seed={11 + i * 7} reduced={reduced} />
        ))}
      </div>
    </div>
  );
}
