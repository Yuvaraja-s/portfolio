import { useEffect, useState } from "react";
import { pickWidth, type Film } from "./films";
import { CHAPTERS } from "./timeline";
import { loadFilms, trackScroll } from "./scroll";

/**
 * The studio without WebGL or motion (reduced motion, Save-Data via the
 * host, a lost context): the current chapter's graded poster under the same
 * copy. Only that one poster is downloaded, never a frame sequence.
 */
export default function StudioStill() {
  const base = import.meta.env.BASE_URL;
  const [films, setFilms] = useState<Record<string, Film>>({});
  const [chapter, setChapter] = useState(0);
  useEffect(() => {
    let live = true;
    loadFilms(base).then((f) => live && setFilms(f));
    return () => {
      live = false;
    };
  }, [base]);
  useEffect(() => trackScroll((s) => setChapter(s.chapter)), []);

  const name = CHAPTERS[chapter]?.film;
  const film = name ? films[name] : undefined;
  const w = film ? pickWidth(film, window.innerWidth, window.devicePixelRatio || 1) : 0;
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen bg-[#08090C] supports-[height:100lvh]:h-[100lvh]" aria-hidden data-studio-still>
      {film && (
        <img key={film.name} src={`${base}studio/${film.name}/poster-${w}.webp`} alt="" decoding="async" className="h-full w-full object-cover" />
      )}
    </div>
  );
}
