import ImageTunnel from "../lab/ImageTunnel/ImageTunnel";
import WalletStack, { type Pass } from "../lab/WalletStack/WalletStack";
import CrumpleCarousel from "../lab/CrumpleCarousel/CrumpleCarousel";
import { projects } from "../../data/resume";
import { postersReady, projectPosterUrl } from "./projectPosters";

let drawn: Promise<void> | null = null;

/** Wait (at most 1.5 s) for the poster faces, then draw every project's poster once for the visit. */
export function ready(): Promise<void> {
  return (drawn ??= postersReady().then(() => void projects.forEach(projectPosterUrl)));
}

/** Every project's poster; without a 2D canvas there are none, and the slot keeps its plain stand-in. */
function posters(): string[] {
  const urls = projects.map(projectPosterUrl);
  if (urls.some((u) => !u)) throw new Error("posters need a 2D canvas");
  return urls;
}

/** The corridor of project posters behind chapter 04's heading. */
export function ProjectTunnel() {
  return <ImageTunnel images={posters()} />;
}

/** The projects as wallet passes; the page raises one from its list. */
export function ProjectPasses(props: { passes: Pass[]; active: number | null; onActive: (i: number | null) => void; sheet: number }) {
  return <WalletStack passes={props.passes} active={props.active} onActiveChange={props.onActive} sheet={props.sheet} />;
}

/** A row of the posters, each captioned with its project's title. */
export function ProjectReel() {
  const urls = posters();
  return <CrumpleCarousel items={projects.map((p, i) => ({ src: urls[i], caption: p.title }))} label="Project posters" />;
}
