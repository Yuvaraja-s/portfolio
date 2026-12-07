import { guide } from "../../lib/guide";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { chapters, stops, tour, type Gesture, type Stop, type TourPhase } from "../../lib/tour";
import { audio, useAudio } from "../../lib/audio";

import { LITE_DEVICE } from "../../lib/device";
import GuideSprite from "./GuideSprite";

const AvatarStage = lazy(() => import("./AvatarStage"));

type Props = {
  stop: Stop;
  step: number;
  phase: TourPhase;
  playing: boolean;
  reduced: boolean;
};

type Box = { x: number; y: number; w: number; h: number };

const PAD = 14;
const TRAIL = 7;
const CALLOUT_W = 340;

const findTarget = (id: string) => document.querySelector<HTMLElement>(`[data-tour="${id}"]`);

/** Space the letterbox bars and HUD take at the top and bottom of the screen. */
const safeTop = () => window.innerHeight * 0.07 + 10;
const safeBottom = () => window.innerHeight * 0.07 + 18;

/** Fires the events a real cursor would, so cards tilt, flip and tint the world. */
function pointAt(el: HTMLElement, x: number, y: number): HTMLElement {
  const hit = document.elementFromPoint(x, y);
  const node = hit instanceof HTMLElement && el.contains(hit) ? hit : el;
  const base = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };
  const ptr = { ...base, pointerType: "mouse", isPrimary: true, pointerId: 99 };
  node.dispatchEvent(new PointerEvent("pointerover", ptr));
  node.dispatchEvent(new PointerEvent("pointermove", ptr));
  node.dispatchEvent(new MouseEvent("mouseover", base));
  return node;
}

function release(node: HTMLElement) {
  const base = { bubbles: true, cancelable: true, view: window, relatedTarget: document.body };
  node.dispatchEvent(new PointerEvent("pointerout", { ...base, pointerType: "mouse", isPrimary: true, pointerId: 99 }));
  node.dispatchEvent(new PointerEvent("pointerleave", { ...base, bubbles: false, pointerType: "mouse", pointerId: 99 }));
  node.dispatchEvent(new MouseEvent("mouseout", base));
}

/** Clicks the control under the touch point, never following a link. */
function press(el: HTMLElement, x: number, y: number) {
  const hit = document.elementFromPoint(x, y);
  const node = hit instanceof HTMLElement && el.contains(hit) && !hit.closest("a") ? hit : el;
  node.click();
}

/**
 * Everything that moves on screen during the tour: the dimmed spotlight with
 * a hole around the current element, a target-lock frame, the guide orb that
 * flies in and touches the element, a leader line and the callout that
 * explains it. One rAF loop writes positions straight to the DOM.
 */
/** Candidate spots for the guide around the callout: [x, y] of its box. */
function avatarSpots(c: Box, aw: number, ah: number, vw: number): [number, number][] {
  // Phones: the callout spans the screen, so there is no room beside it. The
  // guide stands in a column the callout keeps empty on its left (see CSS).
  if (vw < 640) return [[c.x - aw * 0.24, c.y + c.h - ah * 0.98]];
  return [
    [c.x + c.w - aw * 0.22, c.y + c.h - ah * 0.96], // beside the callout, right
    [c.x - aw * 0.78, c.y + c.h - ah * 0.96], // beside the callout, left
    [c.x + c.w - aw * 0.72, c.y - ah * 0.9], // standing on its top edge, right end
    [c.x - aw * 0.28, c.y - ah * 0.9], // standing on its top edge, left end
    [c.x + c.w - aw * 0.7, c.y + c.h - ah * 0.1], // hanging below it, right
    [c.x - aw * 0.3, c.y + c.h - ah * 0.1], // hanging below it, left
  ];
}

/** Keeps the guide on screen (fully, on phones) and clear of the navbar and the tour bar. */
function clampAvatar(x: number, y: number, aw: number, ah: number, vw: number, vh: number): [number, number] {
  const edge = vw < 640 ? 0 : aw * 0.2;
  return [
    Math.min(Math.max(x, -edge), vw - aw + edge),
    Math.min(Math.max(y, safeTop() - ah * 0.15), vh - safeBottom() - ah * 0.9),
  ];
}

function overlap(a: Box, b: Box) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** How bad a spot is: covering the element is worst, then the callout, then leaving the screen. */
function spotCost(x: number, y: number, aw: number, ah: number, target: Box | null, c: Box, vw: number, vh: number) {
  // The figure only fills the middle of its box.
  const body = { x: x + aw * 0.3, y: y + ah * 0.06, w: aw * 0.4, h: ah * 0.9 };
  const inner = { x: c.x + 10, y: c.y + 10, w: c.w - 20, h: c.h - 20 };
  const visible = overlap(body, { x: 0, y: safeTop(), w: vw, h: vh - safeTop() - safeBottom() });
  return (target ? overlap(body, target) * 3 : 0) + overlap(body, inner) * 5 + (body.w * body.h - visible) * 4;
}

export default function TourRig({ stop, step, phase, playing, reduced }: Props) {
  const dimRef = useRef<SVGSVGElement>(null);
  const holeRef = useRef<SVGRectElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lineRef = useRef<SVGLineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const rippleRef = useRef<HTMLSpanElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  const [touched, setTouched] = useState(false);
  const live = useRef({ stop, phase, touched: false, focusAt: 0 });
  live.current.stop = stop;
  live.current.phase = phase;

  // Motion state kept across frames (and across steps, so the orb flies on from where it was).
  const sim = useRef({
    orb: { x: window.innerWidth / 2, y: window.innerHeight / 2, vx: 0, vy: 0 },
    trail: Array.from({ length: TRAIL }, () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 })),
    hole: { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight } as Box,
    avatar: { x: window.innerWidth / 2, y: window.innerHeight, mirror: false, slot: -1 },
    callout: null as { x: number; y: number } | null,
    side: "right" as "right" | "left" | "below" | "above",
    hovered: null as HTMLElement | null,
  });

  // New stop: reset the touch, and let go of whatever the guide was resting on.
  useEffect(() => {
    live.current.touched = false;
    setTouched(false);
    sim.current.callout = null;
    sim.current.avatar.slot = -1;
    return () => {
      const s = sim.current;
      if (s.hovered) release(s.hovered);
      s.hovered = null;
    };
  }, [step]);

  useEffect(() => {
    if (phase === "focus") live.current.focusAt = performance.now();
  }, [phase, step]);

  // The animation loop.
  useEffect(() => {
    let raf = 0;
    const s = sim.current;

    const touch = (el: HTMLElement, x: number, y: number) => {
      live.current.touched = true;
      const st = live.current.stop;
      if (st.action === "hover") s.hovered = pointAt(el, x, y);
      else if (st.action === "click") press(el, x, y);
      const rip = rippleRef.current;
      if (rip) {
        rip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        rip.classList.remove("go");
        void rip.offsetWidth; // restart the CSS animation
        rip.classList.add("go");
      }
      audio.touch();
      orbRef.current?.classList.add("pressed");
      window.setTimeout(() => orbRef.current?.classList.remove("pressed"), 380);
      setTouched(true);
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { stop: st, phase: ph } = live.current;
      const done = ph === "done";
      const el = done ? null : findTarget(st.target);
      const r = el?.getBoundingClientRect();

      // Visible part of the element, kept clear of the letterbox bars.
      let box: Box | null = null;
      if (r && r.width > 0) {
        const top = Math.max(r.top, safeTop());
        const bottom = Math.min(r.bottom, vh - safeBottom());
        box = { x: r.left - PAD, y: top - PAD, w: r.width + PAD * 2, h: Math.max(0, bottom - top) + PAD * 2 };
      }

      // Spotlight hole + lock frame glide to the element.
      if (box) {
        const k = reduced ? 1 : 0.2;
        s.hole.x += (box.x - s.hole.x) * k;
        s.hole.y += (box.y - s.hole.y) * k;
        s.hole.w += (box.w - s.hole.w) * k;
        s.hole.h += (box.h - s.hole.h) * k;
      }
      const h = s.hole;
      holeRef.current?.setAttribute("x", String(h.x));
      holeRef.current?.setAttribute("y", String(h.y));
      holeRef.current?.setAttribute("width", String(Math.max(0, h.w)));
      holeRef.current?.setAttribute("height", String(Math.max(0, h.h)));
      if (frameRef.current) {
        frameRef.current.style.transform = `translate3d(${h.x}px, ${h.y}px, 0)`;
        frameRef.current.style.width = `${h.w}px`;
        frameRef.current.style.height = `${h.h}px`;
      }
      dimRef.current?.classList.toggle("on", ph === "focus" && !!box);
      frameRef.current?.classList.toggle("on", ph === "focus" && !!box);

      // Where the guide is heading: the touch point, held inside the screen while flying.
      let tx = vw / 2;
      let ty = done ? vh * 0.3 : vh / 2;
      if (r && !done) {
        const [fx, fy] = st.touch ?? [0.5, 0.5];
        tx = r.left + r.width * fx;
        ty = r.top + r.height * fy;
        if (box) ty = Math.min(Math.max(ty, box.y + PAD + 6), box.y + box.h - PAD - 6);
      }
      tx = Math.min(Math.max(tx, 28), vw - 28);
      ty = Math.min(Math.max(ty, safeTop() + 18), vh - safeBottom() - 18);

      const o = s.orb;
      if (reduced) {
        o.x = tx;
        o.y = ty;
        o.vx = o.vy = 0;
      } else {
        // Springy flight: overshoots a little, then settles onto the target.
        o.vx = (o.vx + (tx - o.x) * 0.045) * 0.8;
        o.vy = (o.vy + (ty - o.y) * 0.045) * 0.8;
        o.x += o.vx;
        o.y += o.vy;
      }
      if (orbRef.current) orbRef.current.style.transform = `translate3d(${o.x}px, ${o.y}px, 0)`;

      let lead = { x: o.x, y: o.y };
      s.trail.forEach((p, i) => {
        p.x += (lead.x - p.x) * 0.42;
        p.y += (lead.y - p.y) * 0.42;
        lead = p;
        const dot = trailRefs.current[i];
        if (dot) dot.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${1 - i / (TRAIL + 2)})`;
      });

      // Touch down once the guide has landed (or after a moment, whatever happens).
      const settled = Math.hypot(tx - o.x, ty - o.y) < 3 && Math.hypot(o.vx, o.vy) < 0.5;
      const waited = performance.now() - live.current.focusAt > 1800;
      if (ph === "focus" && el && !live.current.touched && (settled || waited)) touch(el, o.x, o.y);

      // Callout beside the element; leader line from the guide to it.
      const card = calloutRef.current;
      if (card && box && live.current.touched && card.childElementCount > 0) {
        const cw = card.offsetWidth;
        const ch = card.offsetHeight;
        const gap = 22;
        const top = safeTop();
        const bottom = vh - safeBottom();
        if (!s.callout) {
          if (vw >= 640 && box.x + box.w + gap + cw < vw - 12) s.side = "right";
          else if (vw >= 640 && box.x - gap - cw > 12) s.side = "left";
          else if (bottom - (box.y + box.h) > ch + gap) s.side = "below";
          else if (box.y - top > ch + gap) s.side = "above";
          else s.side = "below";
        }
        let cx: number;
        let cy: number;
        if (s.side === "right" || s.side === "left") {
          cx = s.side === "right" ? box.x + box.w + gap : box.x - gap - cw;
          cy = Math.min(o.y - 40, box.y + box.h - ch);
          cy = Math.max(cy, box.y);
        } else {
          cx = o.x - cw * 0.3;
          cy = s.side === "below" ? box.y + box.h + gap : box.y - gap - ch;
        }
        cx = Math.min(Math.max(cx, 12), vw - cw - 12);
        cy = Math.min(Math.max(cy, top), bottom - ch);
        if (!s.callout || reduced) s.callout = { x: cx, y: cy };
        else {
          s.callout.x += (cx - s.callout.x) * 0.2;
          s.callout.y += (cy - s.callout.y) * 0.2;
        }
        card.style.transform = `translate3d(${s.callout.x}px, ${s.callout.y}px, 0)`;

        const ex = Math.min(Math.max(o.x, s.callout.x), s.callout.x + cw);
        const ey = Math.min(Math.max(o.y, s.callout.y), s.callout.y + ch);
        const inside = ex === o.x && ey === o.y;
        lineRef.current?.setAttribute("x1", String(o.x));
        lineRef.current?.setAttribute("y1", String(o.y));
        lineRef.current?.setAttribute("x2", String(ex));
        lineRef.current?.setAttribute("y2", String(ey));
        dotRef.current?.setAttribute("cx", String(ex));
        dotRef.current?.setAttribute("cy", String(ey));
        lineRef.current?.parentElement?.classList.toggle("on", !inside);
      } else {
        lineRef.current?.parentElement?.classList.remove("on");
      }

      // The guide avatar: trails the orb in flight, then stands on the callout facing the element.
      const av = avatarRef.current;
      if (av) {
        const aw = av.offsetWidth;
        const ah = av.offsetHeight;
        let mirror = s.avatar.mirror;
        let ax: number;
        let ay: number;
        if (s.callout && card && live.current.touched) {
          // Try a few spots around the callout and stand where the guide hides
          // the least: never on top of the element being explained.
          const c = { x: s.callout.x, y: s.callout.y, w: card.offsetWidth, h: card.offsetHeight };
          // Clamp first, then score: a spot is judged where the guide would really end up.
          const spots = avatarSpots(c, aw, ah, vw).map(([x, y]) => clampAvatar(x, y, aw, ah, vw, vh));
          const scores = spots.map(([x, y], i) => spotCost(x, y, aw, ah, box, c, vw, vh) + i * 40);
          let best = scores.indexOf(Math.min(...scores));
          // Stay put unless another spot is clearly better (no jitter as things settle).
          if (s.avatar.slot >= 0 && scores[s.avatar.slot] <= scores[best] * 1.3 + 400) best = s.avatar.slot;
          s.avatar.slot = best;
          [ax, ay] = spots[best];
          // Face the guide orb (the element) from where the avatar actually stands.
          const centre = ax + aw / 2;
          if (Math.abs(o.x - centre) > 24) mirror = o.x < centre;
        } else {
          if (Math.abs(o.vx) > 0.8) mirror = o.vx < 0; // face the direction of travel
          ax = o.x - aw / 2 + (mirror ? 70 : -70);
          ay = o.y - ah * 0.72;
        }
        [ax, ay] = clampAvatar(ax, ay, aw, ah, vw, vh);
        const k = reduced ? 1 : 0.075;
        s.avatar.x += (ax - s.avatar.x) * k;
        s.avatar.y += (ay - s.avatar.y) * k;
        s.avatar.mirror = mirror;
        av.style.transform = `translate3d(${s.avatar.x}px, ${s.avatar.y}px, 0)`;
        guide.facing = mirror ? -1 : 1; // the 3D avatar turns its body this way
      }

      // While warping between chapters, scale the page around the middle of the screen.
      const main = document.querySelector("main");
      if (main) main.style.transformOrigin = `50% ${window.scrollY + vh / 2}px`;
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  // Narration: read the stop aloud once the guide has touched it.
  const sound = useAudio();
  const speech = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (!touched || phase !== "focus") return;
    speech.current = audio.speak(`${stop.title}. ${stop.say ?? stop.text}`);
    return () => audio.stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touched, phase, step]);

  // Without a voice, the avatar still "talks" while the words appear.
  const [revealing, setRevealing] = useState(false);
  useEffect(() => {
    if (!touched) return;
    setRevealing(true);
    const id = window.setTimeout(() => setRevealing(false), 500 + stop.text.split(" ").length * 60);
    return () => window.clearTimeout(id);
  }, [touched, step, stop.text]);

  // Reading timer, drawn as the bar under the callout; moves on when it fills
  // and the narration (if any) has finished.
  const anim = useRef<Animation | null>(null);
  useEffect(() => {
    if (!touched || phase !== "focus" || !barRef.current) return;
    const duration = 2400 + stop.text.length * 40;
    const a = barRef.current.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration,
      easing: "linear",
      fill: "forwards",
    });
    anim.current = a;
    if (!tour.get().playing) a.pause();
    a.onfinish = () => {
      speech.current.then(() => {
        const now = tour.get();
        if (now.step === step && now.phase === "focus" && now.playing) tour.next();
      });
    };
    return () => {
      a.onfinish = null;
      a.cancel();
      anim.current = null;
    };
  }, [touched, phase, step, stop.text.length]);

  useEffect(() => {
    if (!anim.current) return;
    if (playing) anim.current.play();
    else anim.current.pause();
    if ("speechSynthesis" in window) {
      if (playing) speechSynthesis.resume();
      else speechSynthesis.pause();
    }
  }, [playing]);

  const chapter = chapters[stop.chapterIndex];
  const words = stop.text.split(" ");
  const isLast = step === stops.length - 1;
  const gesture: Gesture = stop.gesture ?? (stop.action && stop.action !== "none" ? "point" : "talk");
  const avatarMode = phase === "travel" ? "travel" : phase === "done" ? "done" : "talk";
  const speaking = sound.speaking || (revealing && !sound.voice);

  return (
    <>
      {/* spotlight: the page dims, with a soft hole around the current element */}
      <svg ref={dimRef} className="tour-dim" aria-hidden>
        <defs>
          <filter id="tour-feather" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <mask id="tour-hole">
            <rect width="100%" height="100%" fill="white" />
            {/* Phones: no blur filter (re-blurring a full-screen mask every frame is heavy on iOS). */}
            <rect ref={holeRef} rx="22" fill="black" filter={LITE_DEVICE ? undefined : "url(#tour-feather)"} />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(8,8,9,0.72)" mask="url(#tour-hole)" />
      </svg>

      {/* target-lock frame */}
      <div ref={frameRef} className="tour-frame" aria-hidden>
        <div key={step} className="tour-frame-inner">
          <i className="tl" />
          <i className="tr" />
          <i className="bl" />
          <i className="br" />
          <span className="tour-scan" />
        </div>
      </div>

      {/* leader line */}
      <svg className="tour-line" aria-hidden>
        <line ref={lineRef} />
        <circle ref={dotRef} r="3.5" />
      </svg>

      {/* the guide */}
      {!reduced &&
        Array.from({ length: TRAIL }, (_, i) => (
          <span
            key={i}
            ref={(el) => (trailRefs.current[i] = el)}
            className="tour-trail"
            style={{ opacity: 0.5 - i * 0.06 }}
            aria-hidden
          />
        ))}
      {!reduced && (
        <div ref={avatarRef} className="tour-avatar" aria-hidden>
          {LITE_DEVICE ? (
            <GuideSprite mode={avatarMode} gesture={gesture} speaking={speaking} />
          ) : (
            <Suspense fallback={null}>
              <AvatarStage mode={avatarMode} gesture={gesture} speaking={speaking} />
            </Suspense>
          )}
        </div>
      )}
      <span ref={rippleRef} className="tour-ripple" aria-hidden />
      <div ref={orbRef} className="tour-orb" aria-hidden>
        <span className="ring a" />
        <span className="ring b" />
        <span className="ring c" />
        <span className="core" />
      </div>

      {/* the explanation, pinned next to what it explains */}
      <div
        ref={calloutRef}
        className={`tour-callout glass ${touched && phase === "focus" ? "on" : ""}`}
        style={{ width: `min(${CALLOUT_W}px, calc(100vw - 24px))` }}
        aria-live="polite"
      >
        {touched && phase === "focus" && (
          <div key={step}>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-web-champagne">
              {chapter.chapter} · {chapter.title}
              <span className="text-mist/70">
                {" "}
                · {stop.beatIndex + 1}/{chapter.beats.length}
              </span>
            </p>
            <motion.h3
              initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 font-display text-xl font-semibold leading-tight tracking-[0.02em] text-paper"
            >
              {stop.title}
            </motion.h3>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              {words.map((w, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.15 + i * 0.035 }}
                  className="inline-block whitespace-pre"
                >
                  {w}{" "}
                </motion.span>
              ))}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-white/10">
                <span ref={barRef} className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-web-gold to-web-champagne" />
              </span>
              <button
                type="button"
                onClick={() => tour.next()}
                className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-mist transition-colors hover:text-web-champagne"
              >
                {isLast ? "Finish" : "Next"} <ArrowRight size={12} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
