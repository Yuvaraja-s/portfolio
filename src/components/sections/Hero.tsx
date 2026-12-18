import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { profile } from "../../data/resume";
import { CITY_CHAPTERS } from "../../worlds/city/chapters";
import { portraitRect } from "../../lib/portraitRect";
import { useAwakening } from "./useAwakening";
import "./awakening.css";
import "./studio/studio.css";

const CHAPTER = CITY_CHAPTERS[0];

/**
 * Home: the name, huge, with the owner standing in front of it. The portrait
 * is drawn behind the page (grains in the studio canvas, or the cut-out photo
 * when the studio shows stills); the name here has the portrait's silhouette
 * cut out of it, so the figure reads as in front of the word.
 */
export default function Hero() {
  const { reached, instant } = useAwakening();
  const on = (n: number) => reached >= n;
  const stage = useRef<HTMLElement>(null);

  // The silhouette's place, shared with the canvas (portraitRect).
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const place = () => {
      const r = portraitRect(window.innerWidth, window.innerHeight);
      el.style.setProperty("--pr-x", `${r.left}px`);
      el.style.setProperty("--pr-y", `${r.top}px`);
      el.style.setProperty("--pr-w", `${r.width}px`);
      el.style.setProperty("--pr-h", `${r.height}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  const cue = (n: number) => `awakening-cue ${on(n) ? "is-on" : ""}`;
  return (
    <section ref={stage} id="top" className="awakening home-stage relative h-[100svh] min-h-[34rem] overflow-hidden">
      <img className="home-photo" src={`${import.meta.env.BASE_URL}studio/portrait-cut.webp`} alt="" aria-hidden decoding="async" />
      <h1 className="sr-only">{profile.name}</h1>
      <p aria-hidden data-tour="hero-name" className={`home-word ${cue(1)}`}>
        {profile.first.toUpperCase()}
      </p>
      <p className={`home-label t-chapter-no ${cue(1)}`}>
        <span className="t-accent">{String(CHAPTER.n).padStart(2, "0")}</span> · {profile.subtitle}
      </p>
      <div className={`home-copy ${cue(2)}`}>
        <p className="home-title">{profile.title}</p>
        <p className="home-line t-hud">Building digital experiences beyond limits.</p>
      </div>
      <a href="#about" data-tour="hero-cta" className={`btn-primary home-cta awakening-cta ${on(3) ? "is-on" : ""} ${instant ? "is-instant" : ""}`}>
        Explore my world <ArrowDown size={15} aria-hidden />
      </a>
    </section>
  );
}
