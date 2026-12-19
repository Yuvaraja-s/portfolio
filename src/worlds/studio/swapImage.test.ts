import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { swapImage } from "./swapImage";

const img = (width: number, height: number) => ({ width, height }) as unknown as ImageBitmap;

describe("swapImage", () => {
  it("frees the GPU copy when the next frame is a different size, so it is reallocated", () => {
    const tex = new THREE.Texture();
    let freed = 0;
    tex.addEventListener("dispose", () => freed++);
    swapImage(tex, img(404, 720));
    swapImage(tex, img(810, 1440));
    expect(freed).toBe(1);
    expect(tex.image).toEqual(img(810, 1440));
  });

  it("keeps the GPU copy for frames of the same size", () => {
    const tex = new THREE.Texture();
    let freed = 0;
    tex.addEventListener("dispose", () => freed++);
    swapImage(tex, img(810, 1440));
    const v = tex.version;
    swapImage(tex, img(810, 1440));
    expect(freed).toBe(0);
    expect(tex.version).toBe(v + 1);
  });
});
