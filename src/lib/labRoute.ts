import { useSyncExternalStore } from "react";

/** The hidden Motion Lab: "#/lab" (every component) or "#/lab/<id>" (one, alone). */
export type LabRoute = { id: string | null; reduced: boolean; frame: boolean };

const PREFIX = "#/lab";

export function parseLabRoute(hash: string): LabRoute | null {
  if (hash !== PREFIX && !hash.startsWith(PREFIX + "/") && !hash.startsWith(PREFIX + "?")) return null;
  const [path, query = ""] = hash.slice(PREFIX.length).split("?");
  const params = new URLSearchParams(query);
  const id = path.replace(/^\/+|\/+$/g, "") || null;
  return { id, reduced: params.get("reduced") === "1", frame: params.get("frame") === "1" };
}

export function labHref(id: string | null, opts: { reduced?: boolean; frame?: boolean } = {}): string {
  const params = new URLSearchParams();
  if (opts.reduced) params.set("reduced", "1");
  if (opts.frame) params.set("frame", "1");
  const q = params.toString();
  return `${PREFIX}${id ? `/${id}` : ""}${q ? `?${q}` : ""}`;
}

const subscribe = (l: () => void) => {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
};
// Cached so useSyncExternalStore sees a stable object while the hash is unchanged.
let lastHash: string | null = null;
let lastRoute: LabRoute | null = null;
const get = () => {
  const h = window.location.hash;
  if (h !== lastHash) {
    lastHash = h;
    lastRoute = parseLabRoute(h);
  }
  return lastRoute;
};

export const useLabRoute = () => useSyncExternalStore(subscribe, get, () => null);

/** Use this rather than <a href="#/lab">: Lenis treats hash links as scroll targets. */
export function openLab(id: string | null) {
  window.location.hash = labHref(id);
}
