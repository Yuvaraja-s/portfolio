import { useEffect, useState } from "react";
import IntroLoader from "../lab/IntroLoader/IntroLoader";
import { intro, useWorldReady } from "../../lib/intro";
import { profile } from "../../data/resume";

/** The doors open after this long even if the scene is still loading. */
const CAP_MS = 4000;
const WORDS = [profile.first.toUpperCase(), profile.last.toUpperCase()];

/**
 * The boot sequence: a black screen, the words rising in, then the doors
 * open onto the rain. They wait for the city's first frame (or CAP_MS), and
 * the city's intro starts as they part.
 */
export default function Loader() {
  const worldReady = useWorldReady();
  const [capped, setCapped] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("booting");
    const id = window.setTimeout(() => setCapped(true), CAP_MS);
    return () => {
      window.clearTimeout(id);
      document.documentElement.classList.remove("booting");
    };
  }, []);

  if (gone) return null;
  return (
    <div role="status" aria-label="Loading">
      <IntroLoader
        contained={false}
        words={WORDS}
        cards={NO_CARDS}
        ready={worldReady || capped}
        onOpen={() => {
          document.documentElement.classList.remove("booting");
          intro.markEntered();
        }}
        onDone={() => setGone(true)}
      />
    </div>
  );
}
const NO_CARDS: string[] = [];
