/**
 * A fixed number of slots handed out by id. The lab's WebGL canvases each hold
 * one while they are live, so no more than two contexts exist at once.
 */
export function createSlotPool(max: number) {
  const held = new Set<string>();
  const subs = new Set<() => void>();
  const changed = () => subs.forEach((fn) => fn());
  return {
    /** True if id holds a slot afterwards (it already did, or one was free). */
    acquire(id: string): boolean {
      if (held.has(id)) return true;
      if (held.size >= max) return false;
      held.add(id);
      changed();
      return true;
    },
    release(id: string): void {
      if (held.delete(id)) changed();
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

/** The lab's pool: at most two live WebGL canvases. */
export const glPool = createSlotPool(2);
