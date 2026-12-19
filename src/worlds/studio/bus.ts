/** Messages between the studio canvas and the page's sections. Pure and tiny: the page imports it. */

type Listener = (key: string) => void;
const pickers = new Set<Listener>();

/** What the studio canvas shows now (null film: none, or the studio is showing stills). */
export type StudioNow = { film: string | null; frame: number; frames: number; aspect: number; pins?: unknown };

export const studioBus = {
  now: { film: null, frame: 0, frames: 1, aspect: 16 / 9 } as StudioNow,
  /**
   * Skills: the page's progress through its pinned stage, the group up now (the bust turns to it),
   * and how far the bust has handed the stage to the keys (0 → 1: it sinks, then hides).
   */
  stack: { local: 0, label: "", out: 0 } as { local: number; label: string; out: number },
  /** A project picked on the wall (its resume.ts key). */
  pick(key: string) {
    pickers.forEach((l) => l(key));
  },
  onPick(l: Listener) {
    pickers.add(l);
    return () => void pickers.delete(l);
  },
};
