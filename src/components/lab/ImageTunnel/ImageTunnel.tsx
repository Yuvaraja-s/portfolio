import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { labShots } from "../demo";
import { loops } from "../shared/loops";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { SEGMENTS, SPEED, approach, pictureFor, wrapZ } from "./tunnel";
import s from "./ImageTunnel.module.css";

type Mode = keyof typeof SPEED;

const WALLS = ["left", "right", "top", "bottom"] as const;
const HOLD_MS = 220; // a press longer than this rushes instead of toggling
const TILT = 6; // degrees the view turns towards the pointer

const LABEL: Record<Mode, string> = { cruise: "Cruising", stopped: "Stopped", rush: "Rushing" };
const LAB_IMAGES = labShots.map((shot) => shot.src);

/**
 * An endless corridor lined with pictures on all four walls, gliding towards
 * you. Click to stop or go, press and hold to rush ahead; it turns a little
 * towards the pointer. Wall segments are recycled as they pass the camera.
 */
export default function ImageTunnel({ images = LAB_IMAGES }: { images?: string[] }) {
  const pics = useRef(images);
  pics.current = images;
  const reduced = useLabReducedMotion();
  const view = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const active = useActive(view, "100px");
  const [mode, setMode] = useState<Mode>("cruise");
  const st = useRef({
    mode: "cruise" as Mode,
    speed: SPEED.cruise as number,
    offset: 0,
    tilt: { x: 0, y: 0, tx: 0, ty: 0 },
    geo: { P: 800, L: 420, S: 260 },
    laps: Array<number>(SEGMENTS).fill(0),
    wake: () => {},
  });
  const press = useRef<{ id: number; timer: number; rushed: boolean } | null>(null);

  const setTarget = (m: Mode) => {
    st.current.mode = m;
    setMode(m);
    st.current.wake();
  };

  /** Place every segment for the current offset, fogging the far ones and swapping pictures on any that wrapped. */
  const place = () => {
    const w = world.current;
    if (!w) return;
    const { offset, geo, tilt, laps } = st.current;
    const D = SEGMENTS * geo.L;
    w.style.transform = `rotateX(${tilt.x.toFixed(3)}deg) rotateY(${tilt.y.toFixed(3)}deg)`;
    w.querySelectorAll<HTMLElement>("[data-seg]").forEach((seg, i) => {
      const z = offset - i * geo.L;
      const far = wrapZ(z, D) + geo.S; // the segment's far edge
      const centre = far + geo.L / 2;
      seg.style.transform = `translate3d(0, 0, ${centre.toFixed(2)}px)`;
      seg.style.setProperty("--fog", Math.pow(Math.max(0, 1 + (far - geo.S) / D), 1.6).toFixed(3));
      const lap = Math.ceil(z / D);
      if (lap !== laps[i]) {
        laps[i] = lap;
        seg.querySelectorAll("img").forEach((img, k) => {
          img.src = pictureFor(pics.current, lap, i, k);
        });
      }
    });
  };

  // Size the corridor to the view: the perspective, segment length and how far past the camera a segment reaches.
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const P = Math.round(Math.max(480, Math.min(900, e.contentRect.width * 0.75)));
      st.current.geo = { P, L: Math.round(P * 0.52), S: Math.round(P * 0.32) };
      el.style.setProperty("--P", `${P}px`);
      el.style.setProperty("--L", `${st.current.geo.L}px`);
      // Wall sizes in px: container query units do not resolve inside the 3D subtree.
      el.style.setProperty("--W", `${e.contentRect.width}px`);
      el.style.setProperty("--H", `${e.contentRect.height}px`);
      place();
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The loop: runs while on screen and moving; sleeps once stopped and settled.
  useEffect(() => {
    const c = st.current;
    if (reduced) {
      c.offset = 0;
      c.tilt = { x: 0, y: 0, tx: 0, ty: 0 };
      place();
      return;
    }
    if (!active) return;
    let raf = 0;
    let last = 0;
    let running = false;
    const tick = (t: number) => {
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; // capped so a long stall does not jump the corridor
      last = t;
      c.speed = approach(c.speed, SPEED[c.mode], dt);
      c.offset += c.speed * c.geo.L * dt;
      c.tilt.x = approach(c.tilt.x, c.tilt.tx, dt, 6);
      c.tilt.y = approach(c.tilt.y, c.tilt.ty, dt, 6);
      place();
      const settled = Math.abs(c.tilt.x - c.tilt.tx) < 0.01 && Math.abs(c.tilt.y - c.tilt.ty) < 0.01;
      if (c.mode === "stopped" && c.speed < 0.001 && settled) {
        c.speed = 0;
        return sleep();
      }
      raf = requestAnimationFrame(tick);
    };
    const sleep = () => {
      running = false;
      last = 0;
      loops.stop();
    };
    c.wake = () => {
      if (running) return;
      running = true;
      loops.start();
      raf = requestAnimationFrame(tick);
    };
    c.wake();
    return () => {
      cancelAnimationFrame(raf);
      if (running) sleep();
      c.wake = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced]);

  useEffect(() => () => window.clearTimeout(press.current?.timer), []);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || reduced || press.current) return;
    const id = e.pointerId;
    press.current = {
      id,
      rushed: false,
      timer: window.setTimeout(() => {
        if (press.current?.id !== id) return;
        press.current.rushed = true;
        setTarget("rush");
      }, HOLD_MS),
    };
  };

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.timer);
    if (p.rushed) setTarget("cruise");
    else if (e.type === "pointerup") setTarget(st.current.mode === "stopped" ? "cruise" : "stopped");
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 2 - 1;
    const py = ((e.clientY - r.top) / r.height) * 2 - 1;
    st.current.tilt.ty = px * TILT;
    st.current.tilt.tx = -py * TILT;
    st.current.wake();
  };

  const onLeave = () => {
    st.current.tilt.tx = 0;
    st.current.tilt.ty = 0;
    st.current.wake();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== " " || reduced) return;
    e.preventDefault();
    setTarget(st.current.mode === "stopped" ? "cruise" : "stopped");
  };

  return (
    <div data-no-web className={s.root}>
      <div
        ref={view}
        className={s.view}
        role="button"
        tabIndex={0}
        aria-label={reduced ? "Image tunnel (still: reduced motion)" : mode === "stopped" ? "Start the tunnel" : "Stop the tunnel"}
        data-mode={reduced ? "still" : mode}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onKeyDown={onKey}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div ref={world} className={s.world}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <div key={i} className={s.seg} data-seg={i}>
              {WALLS.map((wall, k) => (
                <div key={wall} className={`${s.wall} ${s[wall]}`}>
                  <img src={pictureFor(images, 0, i, k)} alt="" loading="lazy" decoding="async" draggable={false} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className={s.hud} aria-live="polite">
        <span className={s.mode}>{reduced ? "Still" : LABEL[mode]}</span>
        {reduced ? "Reduced motion: the corridor holds still." : "Click to stop or go · hold to rush · Space"}
      </p>
    </div>
  );
}
