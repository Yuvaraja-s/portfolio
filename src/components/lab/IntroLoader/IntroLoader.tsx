import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { profile } from "../../../data/resume";
import { useLabReducedMotion } from "../shared/motion";
import { useInView } from "../shared/useActive";
import { introSchedule, type IntroVariant } from "./intro";
import s from "./IntroLoader.module.css";

const NO_CARDS: string[] = [];
/** The site's hero subtitle, word by word. */
const SUBTITLE = "Full stack developer who builds end to end.".split(" ");
type Props = {
  words?: string[];
  variant?: IntroVariant;
  /** Play inside the parent box (with Replay and a sequence toggle) instead of over the whole page. */
  contained?: boolean;
  /** Pictures for the side columns, alternating left and right, five a side (none by default; the lab passes its shots). */
  cards?: string[];
  /** While false the doors stay shut, just before the split; they open once it turns true. */
  ready?: boolean;
  /** Called as the screen splits open. */
  onOpen?: () => void;
  onDone?: () => void;
};

/**
 * A page-load intro. The subtitle rises in word by word and gives way to the
 * initials, picture cards stream up both sides, then the screen splits open
 * onto the page: as doors (sequence A) or as a shutter (sequence B).
 */
export default function IntroLoader({ words = SUBTITLE, variant: initial = "a", contained = true, cards = NO_CARDS, ready = true, onOpen, onDone }: Props) {
  const reduced = useLabReducedMotion();
  const [variant, setVariant] = useState<IntroVariant>(initial);
  const [run, setRun] = useState(0);
  const [gone, setGone] = useState(false);
  const [status, setStatus] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage);
  const [started, setStarted] = useState(!contained);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const readyRef = useRef(ready);
  readyRef.current = ready;
  /** The running timeline, and whether it is waiting at the doors for `ready`. */
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const held = useRef(false);
  // The same words in a new array must not restart the intro.
  const wordsKey = words.join("\u0001");
  const left = cards.filter((_, i) => i % 2 === 0).slice(0, 5);
  const right = cards.filter((_, i) => i % 2 === 1).slice(0, 5);

  useEffect(() => {
    if (ready && held.current) {
      held.current = false;
      tlRef.current?.play();
    }
  }, [ready]);

  useEffect(() => {
    if (inView) setStarted(true);
  }, [inView]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || !started) return;
    const q = gsap.utils.selector(el);
    const veil = q("[data-veil]");
    const panels = q("[data-panel]");
    const wordEls = q("[data-word]");
    const letters = q("[data-letter]");
    const bar = q("[data-bar]");
    const cols = q("[data-col]");
    const seam = q("[data-seam]");
    const content = q("[data-content]");
    const mark = q("[data-mark]");
    const doors = variant === "a";
    const finish = () => {
      setStatus("Intro finished");
      if (!contained) setGone(true);
      doneRef.current?.();
    };

    // Spread: GSAP takes an empty list nested in a target list (no content box when uncontained) as a target itself.
    gsap.set([...veil, ...panels, ...wordEls, ...letters, ...bar, ...cols, ...seam, ...content, ...mark], { clearProps: "all" });
    gsap.set(veil, { pointerEvents: "auto" });
    setStatus(`Playing sequence ${variant.toUpperCase()}`);

    /** Wait at the doors until `ready`. */
    const hold = (t: gsap.core.Timeline) => () => {
      if (readyRef.current) return;
      held.current = true;
      t.pause();
    };
    const open = () => openRef.current?.();

    if (reduced) {
      // No movement: the initials over the page, faded out in 300 ms.
      gsap.set(wordEls, { autoAlpha: 0 });
      const t = gsap.timeline({ onComplete: finish });
      tlRef.current = t;
      t.call(hold(t), [], 0).call(open, [], 0.001);
      t.to(veil, { autoAlpha: 0, duration: 0.3, ease: "none" }, 0.001);
      return () => {
        t.kill();
        held.current = false;
      };
    }

    const at = introSchedule(words, variant);
    const h = el.clientHeight;
    const tl = gsap.timeline({ onComplete: finish });
    tlRef.current = tl;

    // The subtitle rises in, one word at a time.
    gsap.set(letters, { yPercent: 115 });
    gsap.set(bar, { scaleX: 0 });
    gsap.set(cols, { y: h + 20, rotation: (i) => (doors ? 0 : i ? 7 : -7) });
    gsap.set(seam, { [doors ? "scaleY" : "scaleX"]: 0, autoAlpha: 1 });
    // The page behind the doors, when contained (the site's own loader has none: GSAP would warn).
    if (content.length) gsap.set(content, { scale: 1.08, autoAlpha: 0.4 });
    wordEls.forEach((w, i) => {
      tl.fromTo(w, { yPercent: 115, rotation: doors ? 0 : 4 }, { yPercent: 0, rotation: 0, duration: 0.55, ease: "power3.out" }, at.words[i]);
    });

    // …then gives way to the initials.
    tl.to(wordEls, { yPercent: -115, duration: 0.35, ease: "power2.in", stagger: 0.02 }, at.logo - 0.3);
    tl.to(letters, { yPercent: 0, duration: 0.7, ease: "power4.out", stagger: 0.08 }, at.logo);
    tl.to(bar, { scaleX: 1, duration: 0.6, ease: "power3.inOut" }, at.logo + 0.25);

    // Picture cards stream up both sides until the split.
    const stream = at.split + 0.6 - at.cards;
    cols.forEach((c, i) => {
      tl.to(c, { y: -(c as HTMLElement).offsetHeight - 40, duration: stream - i * 0.15, ease: "power1.in" }, at.cards + i * 0.15);
    });

    // A ruby hairline marks the seam, then the screen splits open on it.
    tl.call(hold(tl), [], at.split - 0.3);
    tl.to(seam, { [doors ? "scaleY" : "scaleX"]: 1, duration: 0.3, ease: "power2.out" }, at.split - 0.3);
    tl.to(mark, { scale: 1.12, autoAlpha: 0, duration: 0.45, ease: "power2.in" }, at.split - 0.1);
    tl.set(veil, { pointerEvents: "none" }, at.split);
    tl.call(open, [], at.split);
    tl.to(seam, { autoAlpha: 0, duration: 0.2 }, at.split);
    tl.to(panels[0], { [doors ? "xPercent" : "yPercent"]: -101, duration: 0.8, ease: "expo.inOut" }, at.split);
    tl.to(panels[1], { [doors ? "xPercent" : "yPercent"]: 101, duration: 0.8, ease: "expo.inOut" }, at.split);
    if (content.length) tl.to(content, { scale: 1, autoAlpha: 1, duration: 0.8, ease: "power3.out" }, at.split + 0.1);
    tl.set(veil, { autoAlpha: 0 }, at.done);

    return () => {
      tl.kill();
      held.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, run, variant, reduced, wordsKey, contained]);

  if (gone) return null;

  const veil = (
    <div className={s.veil} data-veil data-variant={variant} aria-hidden="true">
      <div className={`${s.panel} ${s.first}`} data-panel />
      <div className={`${s.panel} ${s.second}`} data-panel />
      <div className={`${s.col} ${s.left}`} data-col>
        {left.map((src) => (
          <img key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <div className={`${s.col} ${s.right}`} data-col>
        {right.map((src) => (
          <img key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <div className={s.mark} data-mark>
        <p className={s.words}>
          {words.map((w, i) => (
            <span key={i} className={s.mask}>
              <span className={s.word} data-word>
                {w}
              </span>
            </span>
          ))}
        </p>
        <span className={s.logo}>
          <span className={s.mask}>
            <span data-letter>Y</span>
          </span>
          <span className={s.mask}>
            <span data-letter>S</span>
          </span>
          <span className={s.bar} data-bar />
        </span>
      </div>
      <span className={s.seam} data-seam />
    </div>
  );

  if (!contained) {
    return (
      <div ref={stage} className={s.fixed}>
        {veil}
      </div>
    );
  }

  return (
    <div ref={root} data-no-web className={s.root}>
      <div ref={stage} className={s.stage}>
        <div className={s.content} data-content>
          <p className={s.kicker}>{profile.subtitle}</p>
          <h3 className={s.name}>{profile.name}</h3>
          <p className={s.title}>{profile.title}</p>
          <p className={s.tagline}>{profile.tagline}</p>
        </div>
        {veil}
      </div>
      <div className={s.controls}>
        <div className={s.toggle} role="group" aria-label="Sequence">
          {(["a", "b"] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={`${s.chip} hit`}
              aria-pressed={variant === v}
              onClick={() => {
                setVariant(v);
                setRun((r) => r + 1);
              }}
            >
              {v === "a" ? "A · Doors" : "B · Shutter"}
            </button>
          ))}
        </div>
        <button type="button" className={`${s.replay} hit`} onClick={() => setRun((r) => r + 1)}>
          Replay
        </button>
        <span className={s.status} role="status">
          {status}
        </span>
      </div>
    </div>
  );
}
