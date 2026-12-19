/** Whether a 3D island may run: anything but the studio's still mode, on a capable, willing device. */
export function islandLive(o: { studio: string | undefined; reduced: boolean; gl: boolean; saveData: boolean }): boolean {
  return o.studio !== "still" && !o.reduced && o.gl && !o.saveData;
}

let gl: boolean | undefined;

/** True when this browser can make a WebGL context. Asked once; the test context is released at once. */
export function hasWebGL(): boolean {
  if (gl !== undefined) return gl;
  if (typeof document === "undefined") return (gl = false);
  try {
    const c = document.createElement("canvas");
    const ctx = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    gl = !!ctx;
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    gl = false;
  }
  return gl;
}
