import { RefObject, useEffect, useRef } from "react";

export type DragHandlers = {
  /** The drag has begun (after the axis lock, for touch). */
  start: (x: number, y: number, t: number) => void;
  move: (dx: number, dy: number, t: number) => void;
  end: (dx: number, dy: number, t: number) => void;
  cancel?: () => void;
};

/** Movement (px) before a touch decides between dragging and scrolling. */
const LOCK = 7;

/**
 * Drag that works the same with a mouse and on phones.
 *
 * Mouse and pen use pointer events. Touch uses touch events with an axis lock:
 * once a finger has moved a few pixels, a swipe along `axis` becomes the drag
 * (and the page is held still), while a swipe the other way is left to scroll
 * the page. This doesn't depend on `touch-action`, which mobile Safari honours
 * unreliably on 3D-transformed content. A tap is not a drag: handle it with
 * onClick, and check `wasDrag()` there so a drag's trailing click is ignored.
 */
export function useLockedDrag(ref: RefObject<HTMLElement>, axis: "x" | "y", handlers: DragHandlers) {
  const h = useRef(handlers);
  h.current = handlers;
  const dragged = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // ---- mouse / pen ----
    let mouse: { x: number; y: number; on: boolean } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if ((e.target as HTMLElement).closest("button, a, input")) return;
      mouse = { x: e.clientX, y: e.clientY, on: false };
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!mouse) return;
      const dx = e.clientX - mouse.x;
      const dy = e.clientY - mouse.y;
      if (!mouse.on) {
        if (Math.hypot(dx, dy) < 5) return;
        mouse.on = true;
        h.current.start(mouse.x, mouse.y, e.timeStamp);
      }
      h.current.move(dx, dy, e.timeStamp);
    };
    const onPointerUp = (e: PointerEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (mouse?.on) {
        dragged.current = performance.now();
        h.current.end(e.clientX - mouse.x, e.clientY - mouse.y, e.timeStamp);
      }
      mouse = null;
    };

    // ---- touch, with an axis lock ----
    let touch: { x: number; y: number; id: number; state: "pending" | "drag" | "scroll" } | null = null;
    const find = (e: TouchEvent) => (touch ? Array.from(e.changedTouches).find((t) => t.identifier === touch!.id) : undefined);
    const onTouchStart = (e: TouchEvent) => {
      if (touch || e.touches.length > 1) return;
      if ((e.target as HTMLElement).closest("button, a, input")) return;
      const t = e.changedTouches[0];
      touch = { x: t.clientX, y: t.clientY, id: t.identifier, state: "pending" };
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = find(e);
      if (!touch || !t || touch.state === "scroll") return;
      const dx = t.clientX - touch.x;
      const dy = t.clientY - touch.y;
      if (touch.state === "pending") {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK) return;
        const along = axis === "x" ? Math.abs(dx) : Math.abs(dy);
        const across = axis === "x" ? Math.abs(dy) : Math.abs(dx);
        if (along < across) {
          touch.state = "scroll";
          return;
        }
        touch.state = "drag";
        h.current.start(touch.x, touch.y, e.timeStamp);
      }
      if (e.cancelable) e.preventDefault(); // hold the page still while dragging
      h.current.move(dx, dy, e.timeStamp);
    };
    const onTouchEnd = (e: TouchEvent) => {
      const t = find(e);
      if (!touch || !t) return;
      if (touch.state === "drag") {
        dragged.current = performance.now();
        h.current.end(t.clientX - touch.x, t.clientY - touch.y, e.timeStamp);
      }
      touch = null;
    };
    const onTouchCancel = () => {
      if (touch?.state === "drag") h.current.cancel?.();
      touch = null;
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchCancel);
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [ref, axis]);

  /** True just after a drag ended, so the click that follows can be ignored. */
  return { wasDrag: () => performance.now() - dragged.current < 350 };
}

/** Release speed (px per ms) along one axis from recent samples. */
export function useVelocity() {
  const samples = useRef<{ v: number; t: number }[]>([]);
  return {
    reset: (v: number, t: number) => (samples.current = [{ v, t }]),
    push: (v: number, t: number) => {
      samples.current.push({ v, t });
      if (samples.current.length > 8) samples.current.shift();
    },
    /** Speed over roughly the last 100ms. */
    get: (v: number, t: number) => {
      const recent = samples.current.find((s) => t - s.t < 110) ?? samples.current[0];
      if (!recent) return 0;
      return (v - recent.v) / Math.max(16, t - recent.t);
    },
  };
}
