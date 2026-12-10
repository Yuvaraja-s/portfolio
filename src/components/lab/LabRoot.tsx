import { useLenis } from "../../hooks/useLenis";
import { intro } from "../../lib/intro";
import { useLabRoute } from "../../lib/labRoute";
import LabPage from "./LabPage";

// There is no boot loader here: let smooth scrolling run from the start.
intro.markEntered();

/** The lab's own root: the homepage's smooth scrolling, none of its loader, world or tour. */
export default function LabRoot() {
  useLenis();
  const route = useLabRoute();
  return route ? <LabPage route={route} /> : null;
}
