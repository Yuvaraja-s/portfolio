import { useEffect, useReducer, useRef, useState } from "react";
import { useChapter } from "../../components/hud/useChapter";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { useMotion } from "../../lib/motion";
import { useTabVisible } from "../shared/useTabVisible";
import { isPhoneClass } from "./quality";
import { mediaFor, mediaMode, shouldLoad } from "./media";
import { initialMedia, mediaReducer } from "./mediaReducer";

const BASE = import.meta.env.BASE_URL;
const GRADIENT = "radial-gradient(ellipse 120% 70% at 50% 100%, #2a0a10 0%, transparent 60%), linear-gradient(#08090c 0%, #191b22 100%)";
const AVIF_PROBE = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAVAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAdbWRhdAoFGAA2wCAyDByAAABYAABAA1LteA==";

let avifOk: Promise<boolean> | null = null;
/** Whether this browser decodes AVIF (for the neighbour preloads; <picture> chooses for itself). */
function supportsAvif(): Promise<boolean> {
  avifOk ??= new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img.width > 0);
    img.onerror = () => done(false);
    img.src = AVIF_PROBE;
  });
  return avifOk;
}

type Conn = { saveData?: boolean };

/**
 * The photographic city behind the page: one pre-rendered picture per chapter
 * (and, where it exists and the device allows, its moving loop). A new
 * chapter's picture decodes out of sight and crossfades in over the old one;
 * the old one stays until then. A picture that fails leaves the gradient.
 */
export default function ChapterMedia({ gl = true }: { gl?: boolean }) {
  const chapter = useChapter() + 1;
  const reduced = usePrefersReducedMotion();
  const { paused } = useMotion();
  const visible = useTabVisible();
  const [phone] = useState(() => isPhoneClass(window.screen.width, window.screen.height));
  const [saveData] = useState(() => !!(navigator as Navigator & { connection?: Conn }).connection?.saveData);
  const mode = mediaMode({ phone, reduced, gl, saveData, paused });
  const [s, dispatch] = useReducer(mediaReducer, initialMedia);
  const [under, setUnder] = useState<number | null>(null);
  const first = useRef(true);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => dispatch({ type: "want", n: chapter }), [chapter]);

  // The outgoing picture stays under the incoming one until the crossfade is over.
  const prevShown = useRef<number | null>(null);
  useEffect(() => {
    if (s.shown === null) return;
    if (prevShown.current !== null && prevShown.current !== s.shown) {
      setUnder(prevShown.current);
      const t = window.setTimeout(() => setUnder(null), reduced ? 260 : 520);
      prevShown.current = s.shown;
      return () => window.clearTimeout(t);
    }
    prevShown.current = s.shown;
  }, [s.shown, reduced]);

  // Neighbours are fetched ahead, once this chapter's own picture is up, so the next crossfade has nothing to wait for.
  const ready = s.shown === chapter;
  useEffect(() => {
    if (!ready) return;
    let live = true;
    supportsAvif().then((avif) => {
      if (!live) return;
      for (const n of [chapter - 1, chapter + 1]) {
        if (n < 1 || n > 6 || !shouldLoad(n, chapter)) continue;
        const m = mediaFor(n, BASE);
        const img = new Image();
        img.sizes = "100vw";
        img.srcset = avif ? m.avifSet : m.webpSet;
      }
    });
    return () => {
      live = false;
    };
  }, [chapter, ready]);

  // The loop plays only in video mode, while the tab is visible; a refusal (autoplay policy, low power) keeps the still.
  const src = s.shown !== null ? mediaFor(s.shown, BASE) : null;
  const wantVideo = mode === "video" && !!src?.mp4 && visible;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!wantVideo) {
      v.pause();
      dispatch({ type: "videoOff" });
      return;
    }
    v.play().then(
      () => dispatch({ type: "videoPlaying" }),
      () => dispatch({ type: "videoRefused" }),
    );
  }, [wantVideo, s.shown]);

  const layers = [under, s.shown, s.pending].filter((n, i, a): n is number => n !== null && a.indexOf(n) === i && !s.failed.includes(n));

  return (
    <div
      className="fixed inset-x-0 top-0 -z-20 h-screen overflow-hidden supports-[height:100lvh]:h-[100lvh]"
      aria-hidden
      data-city-still={s.shown ?? undefined}
      data-media-mode={mode}
      style={{ background: GRADIENT }}
    >
      {layers.map((n) => {
        const m = mediaFor(n, BASE);
        const role = n === s.pending ? "pending" : n === s.shown ? "shown" : "under";
        const entering = role === "shown" && under !== null;
        const settle = role === "shown" && first.current && !reduced;
        return (
          <picture key={n}>
            <source type="image/avif" srcSet={m.avifSet} sizes="100vw" />
            <source type="image/webp" srcSet={m.webpSet} sizes="100vw" />
            <img
              src={m.webp}
              alt=""
              decoding="async"
              data-still={n}
              className={`city2-still absolute inset-0 h-full w-full object-cover${entering ? (reduced ? " city2-in-fast" : " city2-in") : ""}${settle ? " city2-settle" : ""}`}
              style={{ objectPosition: `${m.focus * 100}% 50%`, opacity: role === "pending" ? 0 : 1, zIndex: role === "under" ? 0 : role === "shown" ? 1 : 2 }}
              onLoad={(e) => {
                if (role !== "pending") return;
                const img = e.currentTarget;
                (img.decode ? img.decode() : Promise.resolve()).then(
                  () => dispatch({ type: "decoded", n }),
                  () => dispatch({ type: "decoded", n }),
                );
              }}
              onAnimationEnd={() => (first.current = false)}
              onError={() => dispatch({ type: "error", n })}
            />
          </picture>
        );
      })}
      {src?.mp4 && mode === "video" && (
        <video
          ref={video}
          key={s.shown}
          className="city2-video absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: `${src.focus * 100}% 50%`, opacity: s.video === "playing" ? 1 : 0, zIndex: 3 }}
          muted
          playsInline
          loop
          preload="none"
          poster={src.webp}
        >
          <source src={src.webm} type="video/webm" />
          <source src={src.mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
