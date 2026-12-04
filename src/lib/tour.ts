import { useSyncExternalStore } from "react";
import { yearsExperience } from "../data/resume";
import type { SectionId } from "./world";
import { world } from "./world";

export type Gesture = "wave" | "talk" | "point" | "think" | "celebrate";

export type TourStep = {
  id: SectionId;
  chapter: string;
  title: string;
  line: string;
  gesture: Gesture;
};

/** The guided tour script. The avatar narrates in first person. */
export const tourSteps: TourStep[] = [
  {
    id: "top",
    chapter: "Prologue",
    title: "Welcome in",
    line: "Hey, I'm Yuvaraja. I'll be your guide. Sit back and I'll fly you through everything I build, or use the arrows to jump around.",
    gesture: "wave",
  },
  {
    id: "about",
    chapter: "Chapter 01",
    title: "Origin",
    line: `${yearsExperience}+ years shipping MERN and Web3 apps to production. I started in mechanical engineering, and that habit of building things that don't break followed me into code.`,
    gesture: "talk",
  },
  {
    id: "services",
    chapter: "Chapter 02",
    title: "What I build",
    line: "Full-stack products, Web3 integration, security hardening, performance tuning, AI assistants, and 3D experiences like this one.",
    gesture: "point",
  },
  {
    id: "stack",
    chapter: "Chapter 03",
    title: "The stack",
    line: "This is my stack as a machine. Drag to spin it 360°, explode it into layers, and swap the materials and lighting. Click any layer to see what's inside.",
    gesture: "point",
  },
  {
    id: "experience",
    chapter: "Chapter 04",
    title: "Missions",
    line: "At Thai Green Power Solutions I built a 13-module staking platform, cut API response times by up to 70% with Redis, and fixed 10+ security issues before launch.",
    gesture: "talk",
  },
  {
    id: "projects",
    chapter: "Chapter 05",
    title: "The work",
    line: "Staking platforms, a token sale with on-chain USDT payments, an EV inventory system, an AI office assistant, and my open-source repos. Hover a card and watch the world change colour.",
    gesture: "point",
  },
  {
    id: "approach",
    chapter: "Chapter 06",
    title: "Field manual",
    line: "Four rules I hold every release to: ship fast without breaking things, secure by default, real-time first, and measure before optimizing.",
    gesture: "think",
  },
  {
    id: "education",
    chapter: "Chapter 07",
    title: "Training",
    line: "A mechanical engineering degree, then full-stack, MERN with GenAI, and applied AI courses. I keep learning on purpose.",
    gesture: "talk",
  },
  {
    id: "contact",
    chapter: "Finale",
    title: "Let's build",
    line: "That's the tour. If you've got a system worth building, I'd love to hear about it. Email or WhatsApp, and I reply myself.",
    gesture: "celebrate",
  },
];

export type TourPhase = "travel" | "talk" | "done";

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
    set({ active: true, step, playing: true, phase: "travel" });
  },
  stop() {
    set({ active: false, phase: "travel" });
  },
  go(step: number) {
    if (step < 0 || step >= tourSteps.length) return;
    set({ step, phase: "travel" });
  },
  next() {
    if (state.step >= tourSteps.length - 1) set({ phase: "done" });
    else tour.go(state.step + 1);
  },
  prev() {
    tour.go(state.step - 1);
  },
  arrived() {
    set({ phase: "talk" });
  },
  togglePlay() {
    set({ playing: !state.playing });
  },
};

export function useTour(): TourState {
  return useSyncExternalStore(tour.subscribe, tour.get, tour.get);
}
