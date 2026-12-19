import { profile } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";
import Island from "../three-d/Island";
import { TimeStackStill, timeEntries } from "../three-d/timestack/entries";
import "./studio/studio.css";

const COUNT = timeEntries().length;

/**
 * Chapter 05: the passage. Jobs, certificates and the degree as a stack of
 * dated cards receding into the fog, newest in front; scrolling walks back
 * in time while the passage film plays behind, and the rail of dates takes
 * you to any of them. Without motion it is a plain dated list.
 */
export default function Experience() {
  return (
    <section id="experience" className="studio-rests time-room" style={{ ["--rests-h" as string]: `${COUNT * 100}vh` }}>
      <div className="studio-rests-head">
        <ChapterHeader chapter={chapterOfSection("experience")} />
        <ChapterHeading id="experience" title="Experience" caption="Where I have shipped production code." />
      </div>
      <a className="studio-rests-cv" href={profile.resumeUrl} download>
        Download résumé ↓
      </a>
      <div className="studio-rests-stage time-room-stage">
        <Island gl={false} className="time-island" still={<TimeStackStill />} load={() => import("../three-d/timestack/TimeStack")} props={{}} />
      </div>
    </section>
  );
}
