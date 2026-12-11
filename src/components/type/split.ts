/**
 * Split a line for per-character or per-word animation. Characters are
 * graphemes (an emoji with a skin tone stays one piece) where the browser
 * has Intl.Segmenter; code points otherwise.
 */
export function splitText(text: string, by: "chars" | "words"): string[] {
  if (by === "words") return text.split(/\s+/).filter(Boolean);
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Segmenter) {
    return Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}
