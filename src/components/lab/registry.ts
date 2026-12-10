import type { ComponentType } from "react";

export type LabEntry = {
  /** kebab-case, used in "#/lab/<id>" */
  id: string;
  name: string;
  /** One line, original wording. */
  summary: string;
  /** Tile height in px at desktop. */
  height: number;
  /** Scroll-driven: its single view gets room to scroll above and below. */
  scroll?: boolean;
  /** Uses WebGL (counts against the two-canvas pool). */
  gl?: boolean;
  load: () => Promise<{ default: ComponentType }>;
};

/** Every component in the lab, in build order (simplest first). */
export const LAB: LabEntry[] = [];
