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
  /**
   * data-tour of a different element to scroll to, when the spot to scroll
   * to is not the thing to point at (a pinned panel, scrolled to one act).
   */
  scrollTo?: string;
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
      {
        target: "mood-toggle",
        title: "Change the mood",
        text: "This switch regrades the whole world: Noir, Ruby dusk and Platinum dawn. I'll press it once.",
        action: "click",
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
        text: "This is my ID card. Tap it or spin it round for the back: trained as a mechanical engineer, now shipping Web3 and AI.",
        action: "click",
        touch: [0.5, 0.4],
      },
      {
        target: "stat-key-2",
        title: "Press a key",
        text: "Each stat is a key. Press one and it lights up on the display: API responses up to 70% faster after Redis and Mongo tuning.",
        say: "Each stat is a key. Press one and it lights up on the display: API responses up to seventy percent faster after Redis and Mongo tuning.",
        action: "click",
      },
    ],
  },
  {
    id: "services",
    chapter: "Chapter 02",
    title: "What I build",
    beats: [
      {
        target: "service-cube",
        title: "Six services, one cube",
        text: "Each face is something I'm hired for. Grab the cube and spin it any way you like.",
        action: "hover",
        touch: [0.5, 0.5],
      },
      {
        target: "service-1",
        title: "Web3 integration",
        text: "Pick a side from the list and the cube turns to it. Wallets, on-chain payments and stake NFTs, connected to a normal web app.",
        action: "click",
        touch: [0.3, 0.5],
      },
      {
        target: "service-5",
        title: "3D web experiences",
        text: "Like the one you're flying through right now.",
        action: "click",
        touch: [0.3, 0.5],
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
        text: "Each job is a file on a stack. This one: a 13-module staking platform, API responses up to 70% faster with Redis, and 10+ security issues fixed before launch.",
        say: "Each job is a file on a stack. This one: a thirteen-module staking platform, API responses up to seventy percent faster with Redis, and over ten security issues fixed before launch.",
        action: "hover",
        touch: [0.8, 0.2],
      },
      {
        target: "job-clock",
        title: "Time on the job",
        text: "A flip clock counting every second since I started in September 2023.",
        say: "A flip clock, counting every second since I started in September twenty twenty-three.",
        touch: [0.2, 0.6],
      },
      {
        target: "job-next",
        title: "Throw it to the back",
        text: "Drag the top file sideways and let go, or press here. Next up: Personiv, where I validated 4,000+ records a month at 99%+ accuracy.",
        say: "Drag the top file sideways and let go, or press here. Next up: Personiv, where I validated four thousand records a month at over ninety-nine percent accuracy.",
        action: "click",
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
        text: "Every project is a record. Drag or swipe sideways to flick through: the ones you pass tip toward you and the next one stands up with its record spinning.",
        action: "hover",
        touch: [0.5, 0.4],
      },
      {
        target: "project-next",
        title: "Next record",
        text: "Flick, or press the arrow, and the next sleeve stands up and slides its record out.",
        action: "click",
      },
      {
        target: "project-detail",
        title: "…and read the sleeve notes",
        text: "The record that's standing up gets its details here. Touch the card and the whole 3D world takes on its colour.",
        action: "hover",
        touch: [0.7, 0.3],
      },
      {
        target: "case-panel",
        scrollTo: "case-act-0",
        title: "A case study in acts",
        text: "One build told in four acts. The panel stays put while you scroll; each act lights up the part of the system it's about.",
        touch: [0.75, 0.45],
      },
      {
        target: "case-panel",
        scrollTo: "case-act-2",
        title: "Act III: locked down",
        text: "Scroll on and the story moves: here the admin side, with role-based access, an audit log and mandatory two-factor sign-in.",
        touch: [0.25, 0.55],
      },
      {
        target: "repo-map",
        title: "The repo constellation",
        text: "Every public repo on my GitHub as a star, joined to others in the same language. Tap a star to open the code.",
        action: "hover",
        touch: [0.5, 0.35],
      },
    ],
  },
  {
    id: "approach",
    chapter: "Chapter 06",
    title: "Field manual",
    beats: [
      {
        target: "approach-cabinet",
        title: "Rules on file",
        text: "Four rules I hold to on every build, kept in a filing cabinet. Rule one is open: ship fast, break nothing.",
        gesture: "think",
        action: "hover",
        touch: [0.5, 0.3],
      },
      {
        target: "principle-1",
        title: "Pull a drawer",
        text: "Tap a drawer or pull it down and it slides out. Rule two: security is part of the first commit, not something added after launch.",
        action: "click",
        touch: [0.4, 0.5],
      },
      {
        target: "principle-3",
        title: "Measure, then optimise",
        text: "Rule four: the 70% speed-up came from real metrics, not guesses.",
        say: "Rule four: the seventy percent speed-up came from real metrics, not guesses.",
        action: "click",
        touch: [0.4, 0.5],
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
        text: "Page one of the pad: a B.E. in Mechanical Engineering, where I learned to think in systems. Drag a page up, or swipe it on a phone, to turn it.",
        action: "hover",
        touch: [0.6, 0.6],
      },
      {
        target: "pad-next",
        title: "Turn the page",
        text: "Then the certificates, one per page: AI with ChatGPT and Claude, MERN with GenAI, and a full-stack bootcamp. I keep learning on purpose.",
        action: "click",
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
        touch: [0.2, 0.5],
      },
      {
        target: "brief-chip",
        title: "Build a brief",
        text: "Or tap what you need. Each choice is written onto a ticket with its own reference code.",
        action: "click",
      },
      {
        target: "brief-ticket",
        title: "Send the ticket",
        text: "The ticket sends itself by email or WhatsApp, and a proposed call time drops into your calendar.",
        touch: [0.5, 0.35],
      },
      {
        target: "making-of",
        title: "How it was built",
        text: "Curious how all this works? The making-of page has a timelapse of the site's own history. Thanks for flying with me.",
        gesture: "celebrate",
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
