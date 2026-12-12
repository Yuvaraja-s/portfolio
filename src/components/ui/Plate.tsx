import { createElement, type ReactNode } from "react";

/**
 * Copy that sits straight on a chapter picture gets a plate: near-opaque
 * obsidian with a hairline, so it reads over any part of the photograph.
 * Plates never nest (a card inside a plate drops its own glass).
 */
export default function Plate({ as = "div", className = "", children }: { as?: keyof JSX.IntrinsicElements; className?: string; children?: ReactNode }) {
  return createElement(as, { className: `plate ${className}`.trim(), children });
}
