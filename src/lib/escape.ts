import { useEffect, useRef } from "react";

type Key = { key: string; defaultPrevented: boolean; preventDefault(): void };

/**
 * Escape closes one thing at a time: the most recently opened. Each open
 * panel pushes its close handler and releases it when it closes.
 */
export function createEscapeStack() {
  const stack: (() => void)[] = [];
  return {
    push(fn: () => void) {
      const entry = () => fn();
      stack.push(entry);
      return () => {
        const i = stack.lastIndexOf(entry);
        if (i >= 0) stack.splice(i, 1);
      };
    },
    handle(e: Key) {
      if (e.key !== "Escape" || e.defaultPrevented || stack.length === 0) return;
      e.preventDefault();
      stack[stack.length - 1]();
    },
  };
}

const page = createEscapeStack();
if (typeof window !== "undefined") window.addEventListener("keydown", (e) => page.handle(e));

/** While `active`, Escape calls `onEscape` (unless something opened later is on top). */
export function useEscape(active: boolean, onEscape: () => void) {
  const fn = useRef(onEscape);
  fn.current = onEscape;
  useEffect(() => (active ? page.push(() => fn.current()) : undefined), [active]);
}
