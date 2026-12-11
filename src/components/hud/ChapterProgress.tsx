import { CITY_CHAPTERS } from "../../worlds/city/chapters";

/** Six ticks, the current chapter in red. Decorative: the navigation carries the meaning. */
export default function ChapterProgress({ index }: { index: number }) {
  return (
    <div className="hud-progress" aria-hidden data-chapter-progress={index}>
      <span className="t-hud">CHAPTER PROGRESS</span>
      <span className="hud-ticks">
        {CITY_CHAPTERS.map((c, i) => (
          <span key={c.n} className="hud-tick" data-on={i === index ? "" : undefined} />
        ))}
      </span>
      <span className="t-hud hud-value">
        {String(index + 1).padStart(2, "0")} / {String(CITY_CHAPTERS.length).padStart(2, "0")}
      </span>
    </div>
  );
}
