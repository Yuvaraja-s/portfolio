export type MerciStyle = "blur" | "rise" | "flip" | "wave" | "type" | "scramble";

const STYLES: MerciStyle[] = ["blur", "rise", "flip", "wave", "type", "scramble"];

/** "Thank you" in ten languages. */
export const THANKS: { lang: string; text: string }[] = [
  { lang: "en", text: "Thank you" },
  { lang: "ta", text: "நன்றி" },
  { lang: "hi", text: "धन्यवाद" },
  { lang: "fr", text: "Merci" },
  { lang: "es", text: "Gracias" },
  { lang: "ja", text: "ありがとう" },
  { lang: "de", text: "Danke" },
  { lang: "ar", text: "شكرًا" },
  { lang: "ko", text: "감사합니다" },
  { lang: "pt", text: "Obrigado" },
];

/** Scripts whose letters join or form conjuncts across clusters: splitting them would break the shaping. */
const JOINED = new Set(["ar", "hi", "fa", "ur", "mr", "ne", "bn"]);

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** The pieces a phrase animates in: grapheme clusters, or the whole phrase for joined scripts. */
export function splitForAnimation(text: string, lang: string): string[] {
  if (JOINED.has(lang)) return [text];
  if (segmenter) return [...segmenter.segment(text)].map((s) => s.segment);
  return Array.from(text);
}

export function styleFor(i: number): MerciStyle {
  return STYLES[((i % STYLES.length) + STYLES.length) % STYLES.length];
}
