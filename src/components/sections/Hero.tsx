import { Component, lazy, Suspense, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { profile } from "../../data/resume";
import AnimatedText from "../type/AnimatedText";
import SplitHeading from "../type/SplitHeading";
import { CITY_CHAPTERS } from "../../worlds/city/chapters";
import { useAwakening } from "./useAwakening";
import "./awakening.css";

/** The particle name is not needed until the hero lands, so it stays out of the first download. */
const ParticleText = lazy(() => import("../lab/ParticleText/ParticleText"));

const CHAPTER = CITY_CHAPTERS[0];
const NAME_FONT = '400 100px "Bebas Neue", Impact, "Arial Narrow", sans-serif';

/**
 * Chapter 01, The Awakening: the title as the black lifts, the name rains
 * into place as the hero lands, the role as they rise, the line as the
 * camera starts round them, then the way in. Each piece waits for its beat
 * of the city's intro (useAwakening); a reader who skips ahead gets them all
 * at once, without their entrances.
 */
export default function Hero() {
  const { reached, instant } = useAwakening();
  const on = (n: number) => reached >= n;

  return (
    <section id="top" className="awakening relative flex min-h-[100svh] flex-col justify-end px-5 pb-10 pt-28 sm:px-8 [@media(min-aspect-ratio:1/1)]:justify-center [@media(min-aspect-ratio:1/1)]:py-36">
      <div className="awakening-scrim" aria-hidden />
      <div className="relative mx-auto w-full max-w-6xl">
        <div className="max-w-[46rem] [@media(min-aspect-ratio:1/1)]:max-w-[min(40rem,46vw)]">
          <p className={`t-chapter-no awakening-cue ${on(1) ? "is-on" : ""}`}>
            <span className="t-accent">{String(CHAPTER.n).padStart(2, "0")}</span> · {CHAPTER.title}
          </p>
          <SplitHeading
            as="p"
            text={"THE CITY\nNEVER\nSLEEPS."}
            effect="rise"
            className="t-hero awakening-title mt-3"
            lineClassNames={[undefined, undefined, "awakening-last"]}
            play={on(1)}
            instant={instant}
          />
          <div className="awakening-name mt-4" data-tour="hero-name">
            <h1 className="sr-only">{profile.name}</h1>
            <NameFallback fallback={<PlainName show={on(2)} />}>
              <Suspense fallback={<PlainName show={on(2)} />}>
                <ParticleText text={profile.first.toUpperCase()} font={NAME_FONT} color="#f4f1ee" glow="rgba(212,253,97,0.9)" hint={false} decorative rainIn={on(2)} align="left" />
              </Suspense>
            </NameFallback>
          </div>
          <SplitHeading as="p" text="FULL STACK DEVELOPER" by="words" effect="track" className="awakening-role mt-2" play={on(3)} instant={instant} />
          <AnimatedText text="BUILDING DIGITAL EXPERIENCES BEYOND LIMITS." className="t-sub awakening-line mt-3" play={on(4)} instant={instant} />
          <a
            href="#about"
            data-tour="hero-cta"
            className={`btn-primary awakening-cta mt-6 inline-flex ${on(5) ? "is-on" : ""} ${instant ? "is-instant" : ""}`}
          >
            EXPLORE MY WORLD <ArrowDown size={15} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}

/** The name as plain cinema type: while the particles load, or if they cannot. */
function PlainName({ show }: { show: boolean }) {
  return (
    <span aria-hidden className={`awakening-plain t-hero awakening-cue ${show ? "is-on" : ""}`}>
      {profile.first}
    </span>
  );
}

/** A failed download of the particle name leaves the plain name, not a broken page. */
class NameFallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
