/**
 * Page scroll → the studio timeline. Chapter spans come from the DOM: a
 * chapter starts when its section's top crosses the middle of the view, and
 * sections between chapters fold into the chapter before them.
 */
import { CHAPTERS, sample, type Sample } from "./timeline";
import type { Film } from "./films";

/** Section tops (document px, null if missing) → each chapter's share of the scroll range. */
export function spansFrom(tops: (number | null)[], viewH: number, maxScroll: number): number[] {
  if (maxScroll <= 0) return tops.map((_, i) => (i === 0 ? 1 : 0));
  const starts = [0];
  for (let i = 1; i < tops.length; i++) {
    const prev = starts[i - 1];
    const t = tops[i];
    starts.push(t == null ? prev : Math.min(maxScroll, Math.max(prev, t - viewH * 0.5)));
  }
  return starts.map((s, i) => (i < starts.length - 1 ? starts[i + 1] : maxScroll) - s);
}

/** Calls onChange with the timeline sample now and on every scroll and layout change. Returns the cleanup. */
export function trackScroll(onChange: (s: Sample) => void): () => void {
  let spans: number[] = [];
  let max = 0;
  const measure = () => {
    const vh = window.innerHeight;
    max = Math.max(0, document.documentElement.scrollHeight - vh);
    const tops = CHAPTERS.map((c) => {
      const el = document.getElementById(c.id);
      return el ? el.getBoundingClientRect().top + window.scrollY : null;
    });
    spans = spansFrom(tops, vh, max);
  };
  const fire = () => onChange(sample(max > 0 ? window.scrollY / max : 0, spans));
  const relayout = () => {
    measure();
    fire();
  };
  window.addEventListener("scroll", fire, { passive: true });
  window.addEventListener("resize", relayout);
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(relayout);
  ro?.observe(document.body);
  relayout();
  return () => {
    window.removeEventListener("scroll", fire);
    window.removeEventListener("resize", relayout);
    ro?.disconnect();
  };
}

/** The encoded films (public/studio/films.json), by name; none if it is missing. */
export async function loadFilms(base: string): Promise<Record<string, Film>> {
  try {
    const r = await fetch(`${base}studio/films.json`);
    if (!r.ok) return {};
    const { films } = (await r.json()) as { films: Film[] };
    return Object.fromEntries(films.map((f) => [f.name, f]));
  } catch {
    return {};
  }
}
