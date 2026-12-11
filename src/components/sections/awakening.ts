import { INTRO_BEATS, INTRO_SPAN } from "../../worlds/city/beats";

/**
 * When each part of chapter 01's copy comes in, as intro progress 0–1: the
 * title as the black lifts, the name as the hero lands, the role as they
 * rise, the line as the camera starts round them, the way on near the end.
 */
export const COPY_BEATS = {
  title: 0.4 / INTRO_SPAN,
  name: INTRO_BEATS.land / INTRO_SPAN,
  role: INTRO_BEATS.idle / INTRO_SPAN,
  line: INTRO_BEATS.orbit / INTRO_SPAN,
  cta: (INTRO_BEATS.orbit + 1) / INTRO_SPAN,
} as const;

const ORDER = [COPY_BEATS.title, COPY_BEATS.name, COPY_BEATS.role, COPY_BEATS.line, COPY_BEATS.cta];

/** How many of the copy's beats an intro progress has reached (0–5). */
export function beatsReached(progress: number): number {
  let n = 0;
  while (n < ORDER.length && progress >= ORDER[n] - 1e-9) n++;
  return n;
}

export type Cue = { reached: number; instant: boolean };
const ALL = ORDER.length;

/**
 * One frame of the copy's cues. Leaving the top (station past 0.02) before
 * every beat has played is a skip: the rest arrives at once, without its
 * entrance. It is judged against the previous frame, because the camera
 * snaps the intro to its end in the very frame the station moves.
 */
export function nextCue(prev: Cue, progress: number, station: number): Cue {
  if (prev.reached >= ALL) return prev;
  if (station > 0.02) return { reached: ALL, instant: true };
  return { reached: beatsReached(progress), instant: prev.instant };
}
