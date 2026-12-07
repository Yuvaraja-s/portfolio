import { useSyncExternalStore } from "react";
import { yearsExperience } from "../data/resume";
import type { SectionId } from "./world";
import { world } from "./world";
import { audio } from "./audio";

/**
 * What the guide does when it reaches an element:
 * - hover: rests on it like a cursor (tilts cards, tints the world, flips cards)
 * - click: presses it (selects a stack layer, opens the cert deck)
 * - none:  just locks on and explains
 */
export type TouchAction = "hover" | "click" | "none";

/** Body language for the guide avatar at a stop. */
export type Gesture = "wave" | "talk" | "point" | "think" | "celebrate";

export type Beat = {
  /** Value of the element's data-tour attribute. */
  target: string;
  title: string;
  text: string;
  action?: TouchAction;
  /** Where on the element the guide touches, as fractions of its box. */
  touch?: [number, number];
  /** Defaults to "point" when the guide touches something, else "talk". */
  gesture?: Gesture;
  /** What the voice says, when it should differ from the text (symbols, etc.). */
  say?: string;
};

export type Chapter = {
  id: SectionId;
  chapter: string;
  title: string;
  beats: Beat[];
};

/** The guided tour: chapters of the page, each with stops on real elements. */
export const chapters: Chapter[] = [
  {
    id: "top",
    chapter: "Prologue",
    title: "Welcome in",
    beats: [
      {
        target: "hero-name",
        title: "Yuvaraja Selvapandi",
        text: "Full stack developer for MERN, Web3 and AI. I'll fly you through the site and show you what's here.",
        gesture: "wave",
      },
      {
        target: "hero-cta",
        title: "Your controls",
        text: "Use ← → to jump between stops, space to pause, and Esc to explore on your own.",
        say: "Use the arrow keys to jump between stops, space to pause, and escape to explore on your own.",
        touch: [0.12, 0.5],
      },
    ],
  },
  {
    id: "about",
    chapter: "Chapter 01",
    title: "Origin",
    beats: [
      {
        target: "about-photo",
        title: "That's me",
        text: "Spin my ID card round for the back. I started in mechanical engineering. The habit of building things that don't break came with me into code.",
        action: "hover",
        touch: [0.7, 0.3],
      },
      {
        target: "about-stats",
        title: "By the numbers",
        text: `${yearsExperience}+ years in production, 13 modules on one platform, and API responses up to 70% faster after Redis and Mongo tuning.`,
        action: "hover",
      },
    ],
  },
  {
    id: "services",
    chapter: "Chapter 02",
    title: "What I build",
    beats: [
      {
        target: "service-0",
        title: "Full-stack products",
        text: "From database schema to React UI, I build and ship the whole product.",
        action: "hover",
        touch: [0.75, 0.25],
      },
      {
        target: "service-1",
        title: "Web3 integration",
        text: "Wallets, smart contracts, staking and on-chain payments, all connected to a normal web app.",
        action: "hover",
        touch: [0.75, 0.25],
      },
      {
        target: "service-5",
        title: "3D web experiences",
        text: "Like the one you're flying through right now.",
        action: "hover",
        touch: [0.75, 0.25],
      },
    ],
  },
  {
    id: "stack",
    chapter: "Chapter 03",
    title: "The stack",
    beats: [
      {
        target: "stack-engine",
        title: "My stack as a machine",
        text: "Each layer is a part of the stack I work with. Drag it to spin it 360°.",
        touch: [0.5, 0.45],
      },
      {
        target: "stack-layer-web3",
        title: "Pressing the Web3 layer",
        text: "Click any layer and the machine highlights it and lists the tools inside.",
        action: "click",
      },
      {
        target: "stack-controls",
        title: "Make it yours",
        text: "Explode it into layers, then change the material, colour and lighting to try your own setup.",
        touch: [0.3, 0.2],
      },
    ],
  },
  {
    id: "experience",
    chapter: "Chapter 04",
    title: "Missions",
    beats: [
      {
        target: "job-0",
        title: "Thai Green Power Solutions",
        text: "I built a 13-module staking platform, cut API response times by up to 70% with Redis, and fixed 10+ security issues before launch.",
        action: "hover",
        touch: [0.8, 0.2],
      },
      {
        target: "job-1",
        title: "Before code",
        text: "At Personiv I validated 4,000+ records a month at 99%+ accuracy. That's where I learned to be careful with details.",
        action: "hover",
        touch: [0.8, 0.2],
      },
    ],
  },
  {
    id: "projects",
    chapter: "Chapter 05",
    title: "The work",
    beats: [
      {
        target: "project-filters",
        title: "Filter the work",
        text: "Switch between production builds and open-source repos from my GitHub.",
        action: "click",
        touch: [0.1, 0.5],
      },
      {
        target: "project-crate",
        title: "Dig through the crate",
        text: "Every project is a record. Drag sideways to flick through: the ones you pass tip toward you and the next one stands up with its record spinning.",
        action: "hover",
        touch: [0.5, 0.4],
      },
      {
        target: "project-detail",
        title: "…and read the sleeve notes",
        text: "The record that is standing up gets its details here. Touch the card and the whole 3D world takes on its colour.",
        action: "hover",
        touch: [0.7, 0.3],
      },
    ],
  },
  {
    id: "approach",
    chapter: "Chapter 06",
    title: "Field manual",
    beats: [
      {
        target: "principle-0",
        title: "Rule one",
        text: "Ship fast, break nothing. Flip any card to read the rule behind it.",
        gesture: "think",
        action: "hover",
      },
      {
        target: "principle-1",
        title: "Rule two",
        text: "Security is part of the first commit, not something added after launch.",
        action: "hover",
      },
    ],
  },
  {
    id: "education",
    chapter: "Chapter 07",
    title: "Training",
    beats: [
      {
        target: "education-card",
        title: "Engineering roots",
        text: "B.E. in Mechanical Engineering, where I learned to think in systems.",
        action: "hover",
        touch: [0.75, 0.3],
      },
      {
        target: "cert-deck",
        title: "Flip the pad",
        text: "Then full-stack, MERN with GenAI, and applied AI courses, one per page. I keep learning on purpose.",
        action: "hover",
        touch: [0.5, 0.35],
      },
    ],
  },
  {
    id: "contact",
    chapter: "Finale",
    title: "Let's build",
    beats: [
      {
        target: "contact-actions",
        title: "Your move",
        text: "If you have a system worth building, email or WhatsApp me. I reply to every message myself.",
        gesture: "celebrate",
        touch: [0.2, 0.5],
      },
    ],
  },
];

export type Stop = Beat & { chapterIndex: number; beatIndex: number };

/** Every beat in order, flattened: the tour walks this list. */
export const stops: Stop[] = chapters.flatMap((c, chapterIndex) =>
  c.beats.map((b, beatIndex) => ({ ...b, chapterIndex, beatIndex }))
);

export const firstStopOf = (chapterIndex: number) => stops.findIndex((s) => s.chapterIndex === chapterIndex);

/** travel: flying to the stop · focus: locked on and explaining · done: finished */
export type TourPhase = "travel" | "focus" | "done";

type TourState = {
  active: boolean;
  step: number;
  playing: boolean;
  phase: TourPhase;
};

let state: TourState = { active: false, step: 0, playing: true, phase: "travel" };
const listeners = new Set<() => void>();

function set(patch: Partial<TourState>) {
  state = { ...state, ...patch };
  world.touring = state.active;
  listeners.forEach((l) => l());
}

export const tour = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  start(step = 0) {
    audio.unlockVoice(); // this runs inside the click, so narration is allowed
    set({ active: true, step, playing: true, phase: "travel" });
  },
  stop() {
    audio.stopSpeaking();
    set({ active: false, phase: "travel" });
  },
  go(step: number) {
    if (step < 0 || step >= stops.length) return;
    set({ step, phase: "travel" });
  },
  next() {
    if (state.step >= stops.length - 1) set({ phase: "done" });
    else tour.go(state.step + 1);
  },
  prev() {
    tour.go(state.step - 1);
  },
  arrived() {
    set({ phase: "focus" });
  },
  togglePlay() {
    set({ playing: !state.playing });
  },
};

export function useTour(): TourState {
  return useSyncExternalStore(tour.subscribe, tour.get, tour.get);
}
