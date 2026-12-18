import { describe, expect, it, vi } from "vitest";
import { createFrameCache } from "./frameCache";
import type { Film } from "./films";

const walk: Film = { name: "walk", frames: 240, aspect: 16 / 9, widths: [720] };
const passage: Film = { name: "passage", frames: 240, aspect: 16 / 9, widths: [720] };
const contact: Film = { name: "city-close", frames: 240, aspect: 16 / 9, widths: [720] };

type Fake = { url: string; close: ReturnType<typeof vi.fn> };

/** fetchBitmap whose requests resolve only when the test says so. */
function harness(max = 180, concurrency = 4) {
  const urls: string[] = [];
  const pending = new Map<string, (b: Fake) => void>();
  let inFlight = 0;
  let peak = 0;
  const fetchBitmap = (url: string) => {
    urls.push(url);
    inFlight++;
    peak = Math.max(peak, inFlight);
    return new Promise<ImageBitmap>((res) => {
      pending.set(url, (b) => {
        inFlight--;
        res(b as unknown as ImageBitmap);
      });
    });
  };
  const cache = createFrameCache({ fetchBitmap, max, concurrency, base: "/p/", width: 720 });
  const resolve = async (url: string) => {
    const b: Fake = { url, close: vi.fn() };
    pending.get(url)!(b);
    pending.delete(url);
    await Promise.resolve();
    await Promise.resolve();
    return b;
  };
  const resolveNext = async () => resolve(pending.keys().next().value as string);
  return { cache, urls, pending, resolve, resolveNext, peak: () => peak };
}

const u = (f: Film, i: number) => `/p/studio/${f.name}/720/${String(i).padStart(4, "0")}.webp`;

describe("frame cache", () => {
  it("asks for the wanted frame first", () => {
    const h = harness();
    h.cache.focus(walk);
    h.cache.want(walk, 100);
    expect(h.urls[0]).toBe(u(walk, 100));
  });

  it("falls back to the nearest decoded frame of the same film only", async () => {
    const h = harness(180, 1000);
    h.cache.focus(walk);
    h.cache.want(walk, 90);
    const b90 = await h.resolve(u(walk, 90));
    h.cache.want(walk, 120);
    await h.resolve(u(walk, 120));
    expect(h.cache.nearest(walk, 101)).toBe(b90);
    expect(h.cache.nearest(walk, 90)).toBe(b90);
    expect(h.cache.nearest(passage, 101)).toBeNull();
  });

  it("after a nav jump, downloads only the target film", async () => {
    const h = harness(180, 4);
    h.cache.focus(walk);
    h.cache.want(walk, 10);
    h.cache.focus(contact);
    h.cache.want(contact, 0);
    const mark = h.urls.length;
    for (let k = 0; k < 40; k++) await h.resolveNext();
    const after = h.urls.slice(mark);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every((x) => x.includes("/city-close/"))).toBe(true);
  });

  it("ignores wants for a film that is not in focus", () => {
    const h = harness();
    h.cache.focus(contact);
    h.cache.want(walk, 3);
    expect(h.urls).toEqual([]);
  });

  it("evicts least-recently-used frames beyond max and closes them", async () => {
    const h = harness(3, 1);
    h.cache.focus(walk);
    h.cache.want(walk, 0);
    const got: Fake[] = [];
    for (let k = 0; k < 5; k++) got.push(await h.resolveNext());
    expect(got.filter((b) => b.close.mock.calls.length > 0)).toHaveLength(2);
    expect(got.slice(0, 2).every((b) => b.close.mock.calls.length === 1)).toBe(true);
  });

  it("never runs more requests than its concurrency", async () => {
    const h = harness(180, 3);
    h.cache.focus(walk);
    h.cache.want(walk, 50);
    for (let k = 0; k < 30; k++) await h.resolveNext();
    expect(h.peak()).toBe(3);
  });

  it("closes everything on dispose and stores nothing that lands afterwards", async () => {
    const h = harness(180, 2);
    h.cache.focus(walk);
    h.cache.want(walk, 0);
    const a = await h.resolveNext();
    h.cache.dispose();
    const late = await h.resolveNext();
    expect(a.close).toHaveBeenCalled();
    expect(late.close).toHaveBeenCalled();
    expect(h.cache.nearest(walk, 0)).toBeNull();
  });
});
