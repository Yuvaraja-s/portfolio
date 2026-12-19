import type { CityChapter } from "../../worlds/city/chapters";
import SplitHeading from "./SplitHeading";

/** A chapter's title card: its number, the title in cinema type, and a subtitle. */
export default function ChapterHeader({ chapter }: { chapter: CityChapter }) {
  return (
    <header className="t-plate mb-10 sm:mb-14" data-chapter={chapter.n}>
      <p className="t-chapter-no">
        <span className="t-accent">{String(chapter.n).padStart(2, "0")}</span> · CHAPTER
      </p>
      <SplitHeading as="h2" text={chapter.title} className="t-chapter mt-3 text-[color:var(--c-bone)]" effect="rise" />
      {chapter.subtitle && <p className="t-sub mt-4">{chapter.subtitle}</p>}
    </header>
  );
}
