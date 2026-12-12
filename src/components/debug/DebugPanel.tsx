import { useEffect, useState } from "react";
import { createCrashLog, type Beat } from "../../lib/crashLog";
import { readStation } from "../../lib/world";
import { chapterAt } from "../../worlds/city/chapters";

/** What the browser says about its GPU, probed once with a throwaway context. */
function probeGL(): string {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return "WebGL 2: no";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const out = `WebGL 2: yes · ${gpu} · max texture ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}`;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return out;
  } catch (e) {
    return `WebGL 2: error ${(e as Error).message}`;
  }
}

const where = () => ({ y: Math.round(window.scrollY), chapter: chapterAt(readStation()).index + 1 });
const ago = (t: number) => `${Math.max(0, Math.round((Date.now() - t) / 1000))} s ago`;

function describe(b: Beat) {
  return `at y ${b.y} (chapter ${b.chapter}), ${ago(b.t)}; lost: ${b.lost.join(", ") || "none"}; errors: ${b.errors.join(" | ") || "none"}`;
}

/**
 * ?debug=1: a small panel for phones, to see why effects are missing without
 * a desktop inspector. It shows the device and GPU, whether the 3D city is
 * live or on its still pictures, every lost GPU context, every error, and
 * whether the previous visit was killed (and where).
 */
export default function DebugPanel() {
  const [gl] = useState(probeGL);
  const [log] = useState(() => createCrashLog(window.localStorage, where));
  const [, tick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      log.beat();
      tick((n) => n + 1);
    }, 1000);
    const onLost = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null;
      const name = el?.closest("[data-city-quality]") ? "city" : el?.closest("[id]")?.id || el?.parentElement?.className?.toString().slice(0, 24) || "canvas";
      log.note("lost", `${name} @${where().y}`);
    };
    const onError = (e: ErrorEvent) => log.note("error", e.message);
    const onReject = (e: PromiseRejectionEvent) => log.note("error", String(e.reason).slice(0, 120));
    const onHide = () => log.close();
    document.addEventListener("webglcontextlost", onLost, true);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onReject);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("webglcontextlost", onLost, true);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onReject);
      window.removeEventListener("pagehide", onHide);
    };
  }, [log]);

  const city = document.querySelector("[data-city-quality]");
  const still = document.querySelector("[data-city-still]");
  const cur = log.current();
  const rows: [string, string][] = [
    ["Device", `${navigator.userAgent.replace(/^Mozilla\/5\.0 /, "").slice(0, 110)}`],
    ["Screen", `${screen.width}×${screen.height} @${window.devicePixelRatio}x · view ${window.innerWidth}×${window.innerHeight}`],
    ["GPU", gl],
    ["Motion", `reduce: ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "on" : "off"} · pointer: ${matchMedia("(pointer: fine)").matches ? "fine" : "coarse"}`],
    ["City", city ? `live, tier ${city.getAttribute("data-city-quality")}, frames ${window.__city?.frames() ?? "?"}` : still ? `still pictures (chapter ${still.getAttribute("data-city-still")})` : "not mounted"],
    ["Canvases", String(document.querySelectorAll("canvas").length)],
    ["This visit", describe(cur)],
    ["Last visit", log.previous ? `KILLED ${describe(log.previous)}` : "closed normally (or first visit)"],
  ];

  return (
    <aside
      aria-label="Debug panel"
      className="fixed inset-x-2 bottom-2 z-[1000] max-h-[45vh] overflow-auto rounded-lg border border-white/20 bg-black/90 p-3 font-mono text-[10px] leading-snug text-[#f4f1ee]"
    >
      {rows.map(([k, v]) => (
        <div key={k} className="mb-1">
          <span className="text-[#e32636]">{k}: </span>
          {v}
        </div>
      ))}
    </aside>
  );
}
