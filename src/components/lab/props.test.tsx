import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { labProjects, labShots, profile, services } from "./demo";
import CardBookmark from "./CardBookmark/CardBookmark";
import CircularSlider from "./CircularSlider/CircularSlider";
import ShowcaseCard from "./ShowcaseCard/ShowcaseCard";
import CrumpleReveal from "./CrumpleReveal/CrumpleReveal";
import ImageTunnel from "./ImageTunnel/ImageTunnel";
import IntroLoader from "./IntroLoader/IntroLoader";
import LabIntroLoader from "./IntroLoader";
import NightWindow from "./NightWindow/NightWindow";
import ReceiptPrinter from "./ReceiptPrinter/ReceiptPrinter";
import StepPath from "./StepPath/StepPath";
import TearTicket from "./TearTicket/TearTicket";
import WalletStack from "./WalletStack/WalletStack";
import CrumpleCarousel from "./CrumpleCarousel/CrumpleCarousel";
import Merci from "./Merci/Merci";
import { projects } from "../../data/resume";

const html = (el: JSX.Element) => renderToStaticMarkup(el);

describe("lab components take their content as props", () => {
  it("WalletStack's detail sheets show each pass's points, period and links where it has them", () => {
    const out = html(<WalletStack passes={projects} />);
    for (const p of projects) {
      for (const pt of p.points) expect(out).toContain(pt.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;"));
      if (p.live) expect(out).toContain(`href="${p.live}"`);
      if (p.repo) expect(out).toContain(`href="${p.repo}"`);
    }
    // Links in a sheet that is not out cannot be tabbed to.
    const tabbable = out.match(/<a [^>]*>/g) ?? [];
    expect(tabbable.length).toBe(projects.filter((p) => p.live).length + projects.filter((p) => p.repo).length);
    for (const a of tabbable) expect(a).toContain('tabindex="-1"');
    // The lab demo's passes (no points, no links) render as before.
    expect(html(<WalletStack />)).not.toContain("<a ");
  });

  it("CrumpleCarousel names itself as it is told (screenshots of this site by default)", () => {
    const items = [{ src: "data:image/jpeg;base64,AA", caption: "Poster one" }];
    expect(html(<CrumpleCarousel items={items} label="Project posters" />)).toContain('aria-label="Project posters"');
    expect(html(<CrumpleCarousel items={items} />)).toContain('aria-label="Screenshots of this site"');
  });

  it("WalletStack can be raised from outside and sized for longer sheets", () => {
    const out = html(<WalletStack passes={projects} active={2} sheet={480} />);
    const heads = out.match(/aria-expanded="(true|false)"/g) ?? [];
    expect(heads).toHaveLength(projects.length);
    expect(heads.filter((h) => h.includes("true"))).toHaveLength(1);
    const raisedHead = /aria-expanded="true"[^>]*><span[^>]*>([^<]*)<\/span>/.exec(out)?.[1];
    expect(raisedHead).toBe(projects[2].title);
    expect(out).toContain("--sheet:480px");
    // Tall enough for the closed stack of all of them.
    const h = Number(/height:(\d+)px/.exec(out)?.[1]);
    expect(h).toBeGreaterThanOrEqual((projects.length - 1) * 56 + 480);
  });

  it("ReceiptPrinter lists the items it is given, and the services by default", () => {
    const out = html(<ReceiptPrinter items={[{ key: "m1", title: "Mission one", copy: "c", tags: ["Recon", "Extraction"] }]} />);
    expect(out).toContain("Mission one");
    expect(out).toContain("MISSION ONE");
    expect(out).not.toContain(services[0].title);
    const def = html(<ReceiptPrinter />);
    for (const sv of services) expect(def).toContain(sv.title);
  });

  it("ReceiptPrinter prints the lines, stamp and group name it is given; a service quote by default", () => {
    const items = [{ key: "a", title: "Alpha · Co", copy: "c", tags: ["2020 — Present", "Here"] }];
    const lines = (it: (typeof items)[number]) => [{ label: it.title.toUpperCase() }, { label: "WHEN" }, { label: "Period", value: it.tags[0] }, { label: "Status", value: "Active" }];
    const custom = renderToStaticMarkup(<ReceiptPrinter items={items} lines={lines} stamp={() => "Active"} label="Mission" />);
    expect(custom).toContain('aria-label="Mission"');
    expect(custom).toContain("ALPHA · CO");
    expect(custom).toContain("2020 — Present");
    expect(custom).toMatch(/aria-hidden="true">Active<\/span>/);
    expect(custom).not.toContain("Quote");
    const plain = renderToStaticMarkup(<ReceiptPrinter />);
    expect(plain).toContain('aria-label="Service"');
    expect(plain).toContain("Quote on request");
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

  it("NightWindow runs the route it is given, the overnight train by default", () => {
    const route = { stations: [{ name: "North Yard", at: 0 }, { name: "South Pier", at: 1 }], segments: [] };
    const out = html(<NightWindow route={route} scenery="city" />);
    expect(out).toContain("North Yard");
    expect(out).toContain("South Pier");
    expect(out).not.toContain("Coimbatore");
    expect(html(<NightWindow />)).toContain("Chennai Central");
  });

  it("StepPath walks the steps it is given", () => {
    const out = html(<StepPath steps={[{ title: "First stop", text: "Yard · 2001" }, { title: "Second stop", text: "Pier · 2002" }]} />);
    expect(out).toContain("First stop");
    expect(out).toContain("Pier · 2002");
  });
  it("ShowcaseCard shows the item it is given (title, kicker, image, caption); the first project by default", () => {
    const item = { title: "Night ops", kicker: "Service 01", meta: "Recon · Extraction", chips: ["Recon"], chipsLabel: "Tags", description: "Copy." };
    const out = html(<ShowcaseCard item={item} image={{ src: "/p/card.webp", caption: "Recon · Extraction" }} />);
    expect(out).toContain("Night ops");
    expect(out).toContain("Service 01");
    expect(out).toContain('src="/p/card.webp"');
    expect(out).toContain("Recon · Extraction");
    expect(out).not.toContain(labProjects[0].title);
    expect(html(<ShowcaseCard />)).toContain(labProjects[0].title);
  });

  it("CardBookmark shows the cards it is given (title, tab, caption); the projects by default", () => {
    const out = html(<CardBookmark items={[{ key: "l1", title: "Layer one", tab: "Layer 01", tour: "stack-layer-l1", image: { src: "/p/l1.webp", caption: "JWT · CSRF" } }]} />);
    expect(out).toContain('data-tour="stack-layer-l1"');
    expect(out).toContain("Layer one");
    expect(out).toContain("Layer 01");
    expect(out).toContain("JWT · CSRF");
    expect(out).toContain('aria-label="Layer one, Layer 01"');
    expect(out).not.toContain(labProjects[0].title);
    expect(html(<CardBookmark />)).toContain(labProjects[0].title);
  });

  it("CircularSlider names its ring and captions its cards as given; the site's screenshots by default", () => {
    const out = html(<CircularSlider label="Skills" items={[{ src: "/p/s1.webp", caption: "React.js" }, { src: "/p/s2.webp", caption: "Redis" }]} />);
    expect(out).toContain('aria-label="Skills"');
    expect(out).toContain("React.js");
    expect(out).toContain('src="/p/s2.webp"');
    expect(html(<CircularSlider />)).toContain('aria-label="Screenshots of this site"');
  });

  it("Merci's current phrase is real text for screen readers, not an aria-label on a paragraph", () => {
    const out = html(<Merci phrases={[{ lang: "fr", text: "Merci" }]} />);
    expect(out).not.toMatch(/<p[^>]*aria-label/);
    expect(out).toMatch(/<span class="[^"]*sr[^"]*"[^>]*>Merci<\/span>/);
  });
});

describe("lab pieces never fire a web", () => {
  it("each piece's root opts out of the city's web shooter, so dragging or tapping it never shoots one", () => {
    const pieces = [
      <CardBookmark />, <CircularSlider />, <ShowcaseCard />, <CrumpleReveal />, <ImageTunnel />, <NightWindow />,
      <ReceiptPrinter />, <StepPath />, <TearTicket />, <WalletStack />, <CrumpleCarousel />, <Merci />,
    ];
    for (const el of pieces) {
      const first = html(el).match(/^<[^>]*>/)?.[0] ?? "";
      expect(first, String(el.type.name)).toContain("data-no-web");
    }
  });
});
