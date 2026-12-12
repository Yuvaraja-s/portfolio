/**
 * A record of the current visit, kept in localStorage so that the next visit
 * can tell whether this one ended normally. When iPhone Safari runs out of
 * memory it kills the tab without any event, so a record still marked
 * unclean on the next load means the tab was killed, and says where the
 * reader was and which 3D views had lost their GPU context first.
 * Only used by the ?debug=1 panel.
 */
export type Beat = { t: number; y: number; chapter: number; clean: boolean; lost: string[]; errors: string[] };

const KEY = "ys-crashlog";
const MAX_ERRORS = 10;

/** The stored visit, if it never closed cleanly. */
export function previousCrash(raw: string | null): Beat | null {
  if (!raw) return null;
  try {
    const b = JSON.parse(raw) as Beat;
    return b && b.clean === false ? b : null;
  } catch {
    return null;
  }
}

export function createCrashLog(store: Storage, where: () => { y: number; chapter: number }, now: () => number = Date.now) {
  const previous = previousCrash(store.getItem(KEY));
  let cur: Beat = { t: now(), ...where(), clean: false, lost: [], errors: [] };
  const save = () => {
    try {
      store.setItem(KEY, JSON.stringify(cur));
    } catch {
      /* storage full or blocked: the panel still shows this visit live */
    }
  };
  save();
  return {
    previous,
    current: () => cur,
    beat() {
      cur = { ...cur, t: now(), ...where() };
      save();
    },
    note(kind: "lost" | "error", what: string) {
      cur = kind === "lost" ? { ...cur, lost: [...cur.lost, what] } : { ...cur, errors: [...cur.errors, what].slice(-MAX_ERRORS) };
      save();
    },
    close() {
      cur = { ...cur, clean: true };
      save();
    },
  };
}
