/**
 * A number of slots handed out by id. The lab's WebGL canvases each hold one
 * while they are live, so no more than `max` contexts exist at once. The
 * homepage lowers it to one beside the city's own canvas.
 */
export function createSlotPool(max: number) {
  const held = new Set<string>();
  const leaving = new Map<string, ReturnType<typeof setTimeout>>();
  const subs = new Set<() => void>();
  const changed = () => subs.forEach((fn) => fn());
  const release = (id: string) => {
    const t = leaving.get(id);
    if (t !== undefined) clearTimeout(t);
    leaving.delete(id);
    if (held.delete(id)) changed();
  };
  return {
    /** True if id holds a slot afterwards (it already did, or one was free). */
    acquire(id: string): boolean {
      const t = leaving.get(id);
      if (t !== undefined) {
        clearTimeout(t);
        leaving.delete(id);
      }
      if (held.has(id)) return true;
      if (held.size >= max) return false;
      held.add(id);
      changed();
      return true;
    },
    release,
    /**
     * Release after `ms`, unless id acquires again first. A canvas's context
     * outlives its unmount by R3F's ~500 ms grace, so its slot must too.
     */
    releaseAfter(id: string, ms: number): void {
      if (!held.has(id) || leaving.has(id)) return;
      leaving.set(
        id,
        setTimeout(() => release(id), ms),
      );
    },
    /** Change the number of slots. Holders keep theirs; new ones wait until the count is under n. */
    setCapacity(n: number): void {
      const grew = n > max;
      max = n;
      if (grew) changed();
    },
    live(): string[] {
      return [...held];
    },
    subscribe(fn: () => void): () => void {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
  };
}

/** The lab's pool: at most two live WebGL canvases (one on the homepage). */
export const glPool = createSlotPool(2);
