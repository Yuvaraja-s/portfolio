import { world } from "../../lib/world";

/** Elements a press on never fires a web from (Review Focus 6). */
export const NO_WEB = "a, button, input, textarea, select, label, summary, [role=button], [contenteditable], [data-no-web]";

/** Whether a press on `target` should fire a web: never from a link, control, field or opted-out element. */
export function shouldFireWeb(target: { closest(sel: string): unknown }): boolean {
  return target.closest(NO_WEB) == null;
}

/** A touch that moved under 10 px and lasted under 250 ms. */
export const isTap = (dx: number, dy: number, ms: number) => Math.hypot(dx, dy) < 10 && ms < 250;

/**
 * Fires webs from presses on the page: a primary mouse press on empty scene,
 * a tap on touch screens (so scrolling never fires one), or the W key at the
 * screen's centre. Each sets `world.webShot` to the press in NDC. Returns
 * the unbind function.
 */
export function bindWebShooter(): () => void {
  const fire = (x: number, y: number) => {
    world.webShot = { x: (x / window.innerWidth) * 2 - 1, y: 1 - (y / window.innerHeight) * 2, t: performance.now() };
  };
  const target = (e: Event) => (e.target instanceof Element ? e.target : null);
  let touch: { id: number; x: number; y: number; t: number } | null = null;

  const down = (e: PointerEvent) => {
    const el = target(e);
    if (!e.isPrimary || e.button !== 0 || !el || !shouldFireWeb(el)) return;
    if (e.pointerType === "mouse") fire(e.clientX, e.clientY);
    else touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const up = (e: PointerEvent) => {
    if (!touch || e.pointerId !== touch.id) return;
    const t = touch;
    touch = null;
    if (isTap(e.clientX - t.x, e.clientY - t.y, performance.now() - t.t)) fire(e.clientX, e.clientY);
  };
  const cancel = () => void (touch = null);
  const key = (e: KeyboardEvent) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.key !== "w" && e.key !== "W")) return;
    const el = target(e);
    if (el && el.closest("input, textarea, select, [contenteditable]")) return; // typing a W
    fire(window.innerWidth / 2, window.innerHeight / 2);
  };
  document.addEventListener("pointerdown", down);
  document.addEventListener("pointerup", up);
  document.addEventListener("pointercancel", cancel);
  document.addEventListener("keydown", key);
  return () => {
    document.removeEventListener("pointerdown", down);
    document.removeEventListener("pointerup", up);
    document.removeEventListener("pointercancel", cancel);
    document.removeEventListener("keydown", key);
  };
}
