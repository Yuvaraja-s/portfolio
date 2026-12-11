import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { labShots, profile, services } from "./demo";
import CrumpleReveal from "./CrumpleReveal/CrumpleReveal";
import ImageTunnel from "./ImageTunnel/ImageTunnel";
import IntroLoader from "./IntroLoader/IntroLoader";
import LabIntroLoader from "./IntroLoader";
import ReceiptPrinter from "./ReceiptPrinter/ReceiptPrinter";
import TearTicket from "./TearTicket/TearTicket";

const html = (el: JSX.Element) => renderToStaticMarkup(el);

describe("lab components take their content as props", () => {
  it("ReceiptPrinter lists the items it is given, and the services by default", () => {
    const out = html(<ReceiptPrinter items={[{ key: "m1", title: "Mission one", copy: "c", tags: ["Recon", "Extraction"] }]} />);
    expect(out).toContain("Mission one");
    expect(out).toContain("MISSION ONE");
    expect(out).not.toContain(services[0].title);
    const def = html(<ReceiptPrinter />);
    for (const sv of services) expect(def).toContain(sv.title);
  });

  it("TearTicket prints the name, line and links it is given; today's text and no links by default", () => {
    const out = html(<TearTicket name="Night Pass" line="Gate 6" links={[{ label: "GitHub", href: "https://github.com/x" }]} />);
    expect(out).toContain("Night Pass");
    expect(out).toContain("Gate 6");
    expect(out).toMatch(/<a [^>]*href="https:\/\/github.com\/x"[^>]*>GitHub/);
    const def = html(<TearTicket />);
    expect(def).toContain(profile.name);
    expect(def).toContain(`Full Stack · ${profile.subtitle}`);
    expect(def).not.toContain("<a ");
  });

  it("ImageTunnel lines its walls with the images it is given, the lab shots by default", () => {
    const out = html(<ImageTunnel images={["/p/one.webp", "/p/two.webp"]} />);
    expect(out).toContain('src="/p/one.webp"');
    expect(out).not.toContain(labShots[0].src);
    expect(html(<ImageTunnel />)).toContain(`src="${labShots[0].src}"`);
  });

  it("CrumpleReveal captions the sheets it is given, today's six by default", () => {
    const out = html(<CrumpleReveal sheets={[{ src: "/c/a.webp", caption: "Cert A", size: [1, 1.4] }, { src: "/c/b.webp", caption: "Cert B", size: [1, 1.4] }]} />);
    expect(out).toContain("Cert A");
    expect(out).toContain("Cert B");
    expect(out).not.toContain(labShots[0].caption);
    const def = html(<CrumpleReveal />);
    for (const shot of labShots.slice(0, 5)) expect(def).toContain(shot.caption);
  });

  it("IntroLoader streams the cards it is given (none for a black screen); the lab's streams its shots", () => {
    const out = html(<IntroLoader contained={false} cards={[]} words={["THE", "CITY", "NEVER", "SLEEPS."]} />);
    expect(out).toContain("SLEEPS.");
    expect(out).not.toContain("<img");
    expect(html(<IntroLoader />)).not.toContain("<img");
    const def = html(<LabIntroLoader />);
    expect(def).toContain(`src="${labShots[0].src}"`);
    expect(def).toContain(`src="${labShots[1].src}"`);
  });
});
