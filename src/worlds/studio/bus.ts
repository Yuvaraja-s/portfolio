/** Messages between the studio canvas and the page's sections. Pure and tiny: the page imports it. */

type Listener = (key: string) => void;
const pickers = new Set<Listener>();

/** What the studio canvas shows now (null film: none, or the studio is showing stills). */
export type StudioNow = { film: string | null; frame: number; frames: number; aspect: number; pins?: unknown };

export const studioBus = {
  now: { film: null, frame: 0, frames: 1, aspect: 16 / 9 } as StudioNow,
  /** Skills: the page's progress through its pinned stage and the group up now (the bust turns to it). */
  stack: { local: 0, label: "" },
  /** A project picked on the wall (its resume.ts key). */
  pick(key: string) {
    pickers.forEach((l) => l(key));
  },
  onPick(l: Listener) {
    pickers.add(l);
    return () => void pickers.delete(l);
  },
};
