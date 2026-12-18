import { useEffect, useState } from "react";
import { readStation } from "../../lib/world";
import { chapterAt } from "../../worlds/city/chapters";
import { STUDIO_CHAPTER_IDS, studioChapterAt } from "../../lib/studioChapter";

/** The chapter (0..5) the reader is in, updated at most once a frame while scrolling. */
export function useChapter(): number {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      // The studio tells the page in its own chapters (Services folds into About there).
      if (document.documentElement.dataset.studio) {
        const tops = STUDIO_CHAPTER_IDS.map((id) => {
          const el = document.getElementById(id);
          return el ? el.getBoundingClientRect().top + window.scrollY : null;
        });
        setIndex(studioChapterAt(tops, window.scrollY, window.innerHeight));
      } else setIndex(chapterAt(readStation()).index);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return index;
}
