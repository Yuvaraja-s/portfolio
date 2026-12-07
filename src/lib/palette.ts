/** Bauhaus Primary: the solid colours the interactive pieces are cut from. */
export const RED = "#e63027";
export const ORANGE = "#ff7a1a";
export const YELLOW = "#ffc700";
export const CREAM = "#f5f1e8";
export const INK = "#0a0a0a";

export const PRIMARIES = [RED, ORANGE, YELLOW] as const;

/** Black type on the light primaries, white on red. */
export const inkOn = (c: string) => (c === YELLOW || c === CREAM || c === ORANGE ? INK : "#ffffff");
