import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  accent?: "red" | "blue";
};

export default function ComicPanel({ children, className = "", accent = "red" }: Props) {
  return (
    <div
      className={`comic-panel p-6 ${accent === "blue" ? "shadow-panel-blue" : "shadow-panel"} ${className}`}
    >
      <span
        className="halftone-corner pointer-events-none absolute -left-1.5 -top-1.5 h-6 w-6 opacity-70"
        aria-hidden
      />
      {children}
    </div>
  );
}
