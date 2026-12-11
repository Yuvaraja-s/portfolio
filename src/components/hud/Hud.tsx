import { CITY_CHAPTERS } from "../../worlds/city/chapters";
import ChapterProgress from "./ChapterProgress";
import Cursor from "./Cursor";
import { useChapter } from "./useChapter";
import "./hud.css";

/** The city's heads-up display: location, system status, scene and chapter progress, plus the reticle. */
export default function Hud() {
  const index = useChapter();
  return (
    <>
      <div className="hud" aria-hidden data-hud>
        <div className="hud-corner hud-tl t-hud">
          <span className="hud-value">NEW YORK CITY</span>
          <span>
            LOCATION COORDINATES <span className="hud-value">40.7128° N 74.0060° W</span>
          </span>
        </div>
        <div className="hud-corner hud-tr t-hud">
          <span className="hud-value">
            <span className="hud-dot" />
            SYSTEM ONLINE
          </span>
          <span>WEB SHOOTER READY</span>
        </div>
        <div className="hud-corner hud-bl t-hud">
          <span>SCENE STATUS</span>
          <span className="hud-value" data-scene-status>
            {CITY_CHAPTERS[index].title}
          </span>
        </div>
        <ChapterProgress index={index} />
      </div>
      <Cursor />
    </>
  );
}
