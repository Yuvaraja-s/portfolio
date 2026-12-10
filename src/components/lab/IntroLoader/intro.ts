export type IntroVariant = "a" | "b";

/** When each beat of the intro starts, in seconds: the words 0.18 s apart, then logo, cards, split, done. */
export function introSchedule(words: string[], variant: IntroVariant): { words: number[]; logo: number; cards: number; split: number; done: number } {
  const at = words.map((_, i) => i * 0.18);
  const logo = (at.length ? at[at.length - 1] : 0) + 0.6;
  const cards = logo + 0.5;
  const split = cards + (variant === "a" ? 1.2 : 0.9);
  return { words: at, logo, cards, split, done: split + 0.8 };
}
