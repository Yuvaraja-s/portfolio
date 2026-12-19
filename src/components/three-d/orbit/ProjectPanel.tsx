import { useEffect, useRef } from "react";
import type { Project } from "../../../data/resume";

const no = (i: number) => String(i + 1).padStart(2, "0");

/** One project's details in a glass panel: what the list shows when an item is open. */
export default function ProjectPanel({ project: p, index, onClose }: { project: Project; index: number; onClose(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
    // Capture, and mark it handled: the panel closes before anything opened under it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <aside className="orbit-panel" aria-label={p.title} style={{ ["--accent" as string]: p.accent }}>
      <header>
        <span className="t-hud">{no(index)}</span>
        <button ref={close} type="button" className="orbit-panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>
      <h3>{p.title}</h3>
      <p className="t-hud orbit-panel-meta">
        <span>{p.period}</span>
        <span>{p.kind === "professional" ? "Production" : "Open source"}</span>
      </p>
      <p>{p.description}</p>
      <p className="t-hud">{p.stack.join(" · ")}</p>
      <ul>
        {p.points.map((pt) => (
          <li key={pt}>{pt}</li>
        ))}
      </ul>
      <p className="orbit-panel-links">
        {p.live && (
          <a href={p.live} target="_blank" rel="noreferrer">
            Live ↗
          </a>
        )}
        {p.repo && (
          <a href={p.repo} target="_blank" rel="noreferrer">
            Code ↗
          </a>
        )}
      </p>
    </aside>
  );
}
