import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { intro } from "../../lib/intro";
import { useTabVisible } from "../shared/useTabVisible";
import FilmPlane, { type FrameSource, type PlaneState } from "./FilmPlane";
import Wall from "./wall/Wall";
import Portrait from "./portrait/Portrait";
import Bust from "./bust/Bust";
import { createFrameCache } from "./frameCache";
import { frameIndex, pickWidth, type Film } from "./films";
import { CHAPTERS } from "./timeline";
import { loadFilms, trackScroll } from "./scroll";
import { studioBus } from "./bus";
import { phoneFilm } from "./mode";

declare global {
  interface Window {
    /** Readouts for the browser checks. */
    __studio?: {
      frames(): number;
      chapter(): number;
      film(): string | null;
      frame(): number;
      /** Frame index on screen (-1: none decoded yet). */
      shown(): number;
      ready(): boolean;
    };
  }
}

/** Scroll → film frame, the frame cache, the redraw schedule and the debug readouts. */
function Studio({ films }: { films: Record<string, Film> }) {
  const invalidate = useThree((s) => s.invalidate);
  const base = import.meta.env.BASE_URL;
  const state = useMemo<PlaneState & { chapter: number; local: number }>(
    () => ({ film: null, frame: 0, transition: 1, kind: "none", shown: -1, chapter: 0, local: 0 }),
    [],
  );

  // Phones (< 768 px, fixed for the visit): the films play from every 2nd frame.
  const phone = useMemo(() => window.innerWidth < 768, []);
  const playable = useMemo(
    () => (phone ? Object.fromEntries(Object.entries(films).map(([k, f]) => [k, phoneFilm(f)])) : films),
    [films, phone],
  );
  const { cache, source } = useMemo(() => {
    const any = Object.values(films)[0];
    const width = any ? pickWidth(any, window.innerWidth, window.devicePixelRatio || 1, window.innerHeight) : 720;
    const index = new WeakMap<ImageBitmap, number>();
    const cache = createFrameCache({
      // Phones decode sharper (1280) frames: hold fewer, a little over the ±24 window wanted round the frame shown.
      max: phone ? 50 : 180,
      concurrency: 4,
      base,
      width,
      async fetchBitmap(url) {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        const b = await createImageBitmap(await r.blob());
        index.set(b, Number(url.slice(-9, -5)));
        setTimeout(invalidate); // after the cache has stored it
        return b;
      },
    });
    const source: FrameSource = (film, i) => {
      const bitmap = cache.nearest(film, i);
      // The URL names the source frame; report it in this film's own (maybe stepped) frames.
      if (!bitmap) return null;
      const src = index.get(bitmap) ?? -1;
      return { bitmap, index: src < 0 ? -1 : Math.round(src / (film.step ?? 1)) };
    };
    return { cache, source };
  }, [films, base, invalidate, phone]);
  useEffect(() => () => cache.dispose(), [cache]);

  useEffect(
    () =>
      trackScroll((s) => {
        const name = CHAPTERS[s.chapter]?.film;
        const film = (name && playable[name]) || null;
        if (film?.name !== state.film?.name) cache.focus(film);
        state.film = film;
        state.chapter = s.chapter;
        state.local = s.local;
        state.frame = film ? frameIndex(film, s.local) : 0;
        state.transition = s.transition;
        state.kind = s.kind;
        if (film) cache.want(film, state.frame);
        // The bus speaks source frames (callout pins are keyed to them).
        const step = film?.step ?? 1;
        studioBus.now = film ? { film: film.name, frame: Math.min(state.frame * step, (films[film.name]?.frames ?? 1) - 1), frames: films[film.name]?.frames ?? film.frames, aspect: film.aspect, pins: film.pins } : { film: null, frame: 0, frames: 1, aspect: 16 / 9 };
        invalidate();
      }),
    [films, playable, cache, state, invalidate],
  );

  // The grain is alive: redraw at film rate even when nothing scrolls.
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000 / 24);
    return () => window.clearInterval(id);
  }, [invalidate]);

  const drawn = useRef(0);
  useFrame(() => void drawn.current++);
  useEffect(() => {
    const api = {
      frames: () => drawn.current,
      chapter: () => state.chapter,
      film: () => state.film?.name ?? null,
      frame: () => state.frame,
      shown: () => state.shown,
      ready: () => !state.film || state.shown >= 0,
    };
    window.__studio = api;
    return () => {
      if (window.__studio === api) delete window.__studio;
    };
  }, [state]);

  return (
    <>
      <FilmPlane state={state} source={source} />
      <Portrait state={state} />
      <Bust state={state} />
      <Wall state={state} />
    </>
  );
}

/**
 * The studio: one fixed, full-screen canvas behind the page. The current
 * chapter's film plays by scroll on a full-screen plane; the 3D pieces of
 * later chapters draw over it in the same pass.
 */
export default function StudioWorld() {
  const visible = useTabVisible();
  const [films, setFilms] = useState<Record<string, Film> | null>(null);
  useEffect(() => {
    let live = true;
    loadFilms(import.meta.env.BASE_URL).then((f) => live && setFilms(f));
    return () => {
      live = false;
    };
  }, []);

  // 100lvh: a phone's URL bar showing or hiding must not resize (and re-render) the canvas.
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen bg-[#0b0b0c] supports-[height:100lvh]:h-[100lvh]" aria-hidden data-studio>
      <Canvas
        frameloop={visible ? "demand" : "never"}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        camera={{ position: [0, 0, 0], fov: 50, near: 0.1, far: 60 }}
        onCreated={() => {
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        {films && <Studio films={films} />}
      </Canvas>
    </div>
  );
}
