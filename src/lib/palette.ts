/**
 * The comic palette: red, yellow, black and cream, the four inks of a
 * classic comic page. Orange was dropped: it sits between red and yellow and
 * can't be told apart from either (1.67:1 contrast with each).
 */
export const RED = "#e63027";
export const YELLOW = "#ffc700";
export const CREAM = "#f5f1e8";
export const INK = "#0a0a0a";
/** A black comic panel: the fourth colour where a set needs four. */
export const PANEL = "#1a1a1a";
export const PRIMARIES = [RED, YELLOW, CREAM] as const;
/** Black type on the light inks, white on red and black panels. */
export const inkOn = (c: string) => (c === YELLOW || c === CREAM ? INK : "#ffffff");
/** An accent drawn on the dark page: a black panel colour would vanish, so it shows as cream. */
export const onDark = (c: string) => (c === PANEL ? CREAM : c);
