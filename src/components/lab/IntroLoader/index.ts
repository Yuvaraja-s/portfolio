import { createElement, type ComponentProps } from "react";
import { labShots } from "../demo";
import IntroLoader from "./IntroLoader";

/** The pictures that stream up both sides in the lab: screenshots of this site. */
const LAB_CARDS = labShots.map((shot) => shot.src);

/** The lab's Intro Loader: the component with the lab's picture cards. */
export default function LabIntroLoader(props: ComponentProps<typeof IntroLoader>) {
  return createElement(IntroLoader, { cards: LAB_CARDS, ...props });
}
