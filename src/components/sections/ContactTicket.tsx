import TearTicket from "../lab/TearTicket/TearTicket";
import { profile } from "../../data/resume";
import { contactLinks } from "./contactLinks";

const LINKS = contactLinks();

/** Chapter 06's admission ticket: the owner's name and every way to reach them, from the résumé. Loaded on demand. */
export default function ContactTicket() {
  return <TearTicket name={profile.name} line="FULL STACK DEVELOPER" links={LINKS} />;
}
