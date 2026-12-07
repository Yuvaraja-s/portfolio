/**
 * Ruby & Platinum: black, deep ruby and cool platinum, with wine and graphite
 * as the rich dark fourth colours where a set needs four.
 */
export const RED = "#e0213f"; // ruby: actions, the name's extrusion
export const YELLOW = "#d9dee6"; // platinum: highlights and labels (slot kept from the old theme)
export const CREAM = "#f2f4f7"; // paper: cool white
export const WINE = "#7a1023"; // deep ruby panel
export const INK = "#0b0c0f";
/** A graphite panel: the dark fourth colour in a set. */
export const PANEL = "#1a1d23";
export const PRIMARIES = [RED, YELLOW, WINE] as const;
/** Black type on the light metals, white on ruby, wine and graphite. */
export const inkOn = (c: string) => (c === YELLOW || c === CREAM ? INK : "#ffffff");
/** An accent drawn on the dark page: dark panels would vanish, so they show lighter. */
export const onDark = (c: string) => (c === PANEL ? YELLOW : c === WINE ? RED : c);
