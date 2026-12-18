/** Messages between the studio canvas and the page's sections. Pure and tiny: the page imports it. */

type Listener = (key: string) => void;
const pickers = new Set<Listener>();

export const studioBus = {
  /** A project picked on the wall (its resume.ts key). */
  pick(key: string) {
    pickers.forEach((l) => l(key));
  },
  onPick(l: Listener) {
    pickers.add(l);
    return () => void pickers.delete(l);
  },
};
