import { profile } from "../../../data/resume";
import { contactLinks } from "../../sections/contactLinks";

/** The pass as plain markup: its front (photo, name, title) and every way to reach the owner. */
export function ContactStill() {
  return (
    <div className="pass-still">
      <figure className="pass-still-card">
        <img src={profile.photoUrl} alt={profile.name} width={profile.photoPx[0]} height={profile.photoPx[1]} loading="lazy" decoding="async" />
        <figcaption>
          <strong>{profile.name}</strong>
          <span>{profile.title}</span>
        </figcaption>
      </figure>
      <ul className="pass-still-links">
        {contactLinks().map((l) => (
          <li key={l.label}>
            <a href={l.href} {...(/^https?:/.test(l.href) ? { target: "_blank", rel: "noreferrer" } : {})}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
