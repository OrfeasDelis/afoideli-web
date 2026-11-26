// @vitest-environment jsdom
// The tile layout (components/templates/collection/tile): a tiles record's collection page in the order of a reference
// collection page the owner chose (kept outside the repository), in this site's own design. The opener by its hero's
// shape, with the one h1 and the one action on a solid panel; the about split with what the head stated; a landscape
// band; the other photographs as a row or a grid by the visitor's choice; files beside the showrooms; similar
// collections with what each counts; the enquiry once. Every other family keeps the standard template. The range
// band's tests are in collection-tile-range.test.tsx.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { SIMILAR_SIZES } from "@/components/templates/collection/shared/model";
import { OPENER_SIZES } from "@/components/templates/collection/tile/model";
import { ShowroomsSection } from "@/components/templates/home/ShowroomsSection";
import type { CollectionView, ImageView } from "@/lib/content";
import elMessages from "../../messages/el.json";
import { renderClient } from "../behaviour/render-client.tsx";
import { collection, FURNITURE, MINIMAL, photo, TILE } from "./collection-fixtures";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const NB = " ";
const tall = (name: string, extra: Partial<ImageView> = {}): ImageView => photo(name, { width: 800, height: 1000, ...extra });
const landscape = (name: string, extra: Partial<ImageView> = {}): ImageView => photo(name, { width: 2100, height: 900, ...extra });

/** TILE with portrait photographs, a landscape one and what one of them shows. */
const PAGE: CollectionView = {
  ...TILE,
  media: {
    hero: tall("hero", { shown: [{ role: "floor", product: "Πλακάκι δοκιμής c1", size: "60×120" }] }),
    card: tall("card"),
    portraits: [tall("p1", { caption: "Λεζάντα δοκιμής" }), tall("p2", { shown: [{ role: "wall", product: "Πλακάκι δοκιμής c2", size: null }] })],
    wide: landscape("w", { caption: "Λεζάντα ζώνης" }),
  },
};

const other = (slug: string, sub: string | null): CollectionView =>
  collection({ id: slug, slug, name: `Συλλογή ${slug}`, category: "tiles", sub, href: `/collections/${slug}`, colours: TILE.colours, thickness: TILE.thickness });

const render = (view: CollectionView, extra: Partial<Parameters<typeof CollectionPage>[0]> = {}) => renderClient(<CollectionPage collection={view} {...extra} />);
const sectionIds = (container: HTMLElement): string[] => [...container.querySelectorAll("main section[id]")].map((section) => section.id);
const factsOf = (scope: Element): string[][] =>
  [...scope.querySelectorAll(".fb-collection-facts > div")].map((fact) => [fact.querySelector("dt")?.textContent ?? "", fact.querySelector("dd")?.textContent ?? ""]);

describe("which layout a record takes", () => {
  it("gives a tiles record the tile layout and every other family the standard template, by the record's category", () => {
    expect(render(PAGE).container.querySelector("main.fb-collection.fb-collection--tile")).not.toBeNull();
    cleanup();
    for (const view of [FURNITURE, MINIMAL]) {
      const { container } = render(view);
      expect(container.querySelector(".fb-collection--tile")).toBeNull();
      expect(container.querySelector(".fb-collection-head")).not.toBeNull();
      cleanup();
    }
  });
});

describe("the tile layout's order", () => {
  it("puts each part the record has data for in the one order, the enquiry last", () => {
    const { container } = render(PAGE, { similar: [other("a", "stone"), other("b", null)], configurator: { title: "Διαμόρφωση δοκιμής", content: <p>Διαμορφωτής δοκιμής</p> } });

    expect(sectionIds(container)).toEqual(["about", "photos", "range", "configurator", "documents", "showrooms", "similar", "enquiry"]);
    expect(container.querySelector(".fb-tile-opener")?.compareDocumentPosition(container.querySelector("#about") as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelector(".fb-tile-band")?.compareDocumentPosition(container.querySelector("#photos") as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect([...container.querySelectorAll(".section-nav a")].map((link) => link.getAttribute("href"))).toEqual(["#about", "#photos", "#range", "#configurator", "#documents", "#similar"]);
  });

  it("looks finished for a record with a name, a summary and one photograph: the opener, the line on what is missing, the showrooms and the enquiry", () => {
    const { container } = render({ ...MINIMAL, category: "tiles" });

    expect(sectionIds(container)).toEqual(["about", "showrooms", "enquiry"]);
    expect(container.querySelector("#about")).toHaveTextContent("δεν δίνονται στην πηγή");
    expect(container.querySelector("#about img")).toBeNull();
    expect(container.querySelector(".section-nav")).toBeNull();
  });

  it("shows the open issues of a source under the opener, as a notice", () => {
    render(PAGE, { openIssues: ["Ο κωδικός T-002 τυπώνεται δύο φορές."] });

    expect(screen.getByText("Σε έλεγχο με τον κατασκευαστή")).toBeInTheDocument();
    expect(screen.getByText("Ο κωδικός T-002 τυπώνεται δύο φορές.")).toBeInTheDocument();
  });
});

describe("the opener", () => {
  it("has the page's one h1, the trail from Home, the lead, and the one action with the save toggle on a solid panel", () => {
    const { container } = render(PAGE);
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(within(opener).getByRole("heading", { level: 1 })).toHaveTextContent(PAGE.name);
    expect(container.querySelector(".crumb a")).toHaveTextContent("Αρχική");
    // Every brand of a record has its page: the kicker links the view's own address for it.
    expect(opener.querySelector(".fb-tile-opener__panel .kicker")).toHaveTextContent("Brand Test");
    expect(opener.querySelector(".fb-tile-opener__panel .kicker a")).toHaveAttribute("href", "/brands/brand-test");
    expect(opener.querySelector(".fb-tile-opener__lead")).toHaveTextContent(PAGE.intro);
    expect(opener.querySelectorAll(".ad-btn--primary")).toHaveLength(1);
    expect(opener.querySelector(".ad-btn--primary")).toHaveTextContent("Ζητήστε δείγματα");
    expect(opener.querySelector(".ad-btn--primary")).toHaveAttribute("href", "#enquiry");
    expect(within(opener).getByRole("button", { pressed: false })).toBeInTheDocument();
  });

  it("opens a portrait hero as a split: the panel beside the photograph in the system's 4:5 frame, what it shows below", () => {
    const { container } = render(PAGE);
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;
    const media = opener.querySelector(".fb-tile-opener__media") as HTMLElement;

    expect(opener).toHaveClass("fb-tile-opener--split");
    expect(opener).not.toHaveClass("fb-tile-opener--wide");
    expect(media.querySelector("img")).toHaveAttribute("alt", PAGE.media.hero?.alt);
    expect(media.querySelector("img")).toHaveAttribute("sizes", OPENER_SIZES.split);
    // The split's frame is the 4:5 ratio the stylesheet sets: no shape of its own on the element.
    expect(media).not.toHaveAttribute("style");
    expect(opener.querySelector(".fb-tile-opener__panel img")).toBeNull();
    expect(opener.querySelector(".fb-tile-opener__shown")).toHaveTextContent("Πλακάκι δοκιμής c1");
  });

  it("opens a landscape hero across the window, in a frame of the photograph's own shape", () => {
    const { container } = render({ ...PAGE, media: { ...PAGE.media, hero: landscape("hero") } });
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;
    const media = opener.querySelector(".fb-tile-opener__media") as HTMLElement;

    expect(opener).toHaveClass("fb-tile-opener--wide");
    expect(media.style.getPropertyValue("--fb-hero-ratio")).toBe("2100 / 900");
    expect(media.querySelector("img")).toHaveAttribute("sizes", OPENER_SIZES.wide);
    expect(within(opener).getByRole("heading", { level: 1 })).toHaveTextContent(PAGE.name);
  });

  it("opens a landscape hero too small for the window as a split, in the page's column, never stretched across the window", () => {
    const { container } = render({ ...PAGE, media: { ...PAGE.media, hero: photo("hero", { width: 1000, height: 600 }) } });
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;
    const media = opener.querySelector(".fb-tile-opener__media") as HTMLElement;

    expect(opener).toHaveClass("fb-tile-opener--split");
    expect(media).not.toHaveAttribute("style");
    expect(media.querySelector("img")).toHaveAttribute("sizes", OPENER_SIZES.split);
  });

  it("opens on the page's ground, with no photograph and no placeholder, for a record without a hero", () => {
    const { container } = render({ ...PAGE, media: { ...PAGE.media, hero: null } });

    expect(container.querySelector(".fb-tile-opener--plain")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener__media")).toBeNull();
    expect(container.querySelector(".fb-tile-opener .ad-media--empty")).toBeNull();
  });

  it("states the lead once on the page", () => {
    render(PAGE);
    expect(screen.getAllByText(PAGE.intro)).toHaveLength(1);
  });
});

describe("the about split", () => {
  it("says what the head stated beside a wide opener: the facts, the photograph beside them with its caption", () => {
    const { container } = render({ ...PAGE, media: { ...PAGE.media, hero: landscape("hero") } });
    const about = container.querySelector("#about") as HTMLElement;

    expect(within(about).getByRole("heading", { level: 2 })).toHaveTextContent("Η συλλογή");
    expect(factsOf(about)).toEqual([
      ["Χρώματα", "2"],
      ["Πάχος", `6 / 9${NB}mm`],
      ["Χρήση", "Δάπεδα"],
    ]);
    expect(about.querySelectorAll("figure img")).toHaveLength(1);
    expect(about.querySelector("figcaption")).toHaveTextContent("Λεζάντα δοκιμής");
  });

  it("moves the facts into a split opener's panel, so they stand in the first view, and keeps the photograph in the split (A-09)", () => {
    const { container } = render(PAGE);
    const panel = container.querySelector(".fb-tile-opener--split .fb-tile-opener__panel") as HTMLElement;
    const about = container.querySelector("#about") as HTMLElement;

    expect(factsOf(panel)).toEqual([
      ["Χρώματα", "2"],
      ["Πάχος", `6 / 9${NB}mm`],
      ["Χρήση", "Δάπεδα"],
    ]);
    expect(about.querySelector(".fb-collection-facts")).toBeNull();
    expect(about.querySelectorAll("figure img")).toHaveLength(1);
  });

  it("leaves the about split out when a split opener took its facts and it has no photograph or editorial (A-09)", () => {
    const { container } = render({ ...PAGE, media: { hero: tall("hero"), card: tall("hero") } });
    expect(container.querySelector("#about")).toBeNull();
    expect(factsOf(container.querySelector(".fb-tile-opener__panel") as HTMLElement)).toHaveLength(3);
  });

  it("takes the editorial's title, text and photograph, and leaves no separate editorial section", () => {
    const editorial = { eyebrow: "Σε ένα σπίτι", title: "Τίτλος δοκιμής", body: "Κείμενο δοκιμής για τη συλλογή.", image: tall("ed", { shown: [{ role: "floor", product: "Πλακάκι δοκιμής c1", size: "60×60", href: "#range" }] }) };
    const { container } = render({ ...PAGE, editorial });
    const about = container.querySelector("#about") as HTMLElement;

    expect(within(about).getByRole("heading", { level: 2 })).toHaveTextContent("Τίτλος δοκιμής");
    expect(about).toHaveTextContent("Σε ένα σπίτι");
    expect(about).toHaveTextContent("Κείμενο δοκιμής για τη συλλογή.");
    expect(about.querySelector("figure img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής ed");
    expect([...about.querySelectorAll(".ad-shown a")].map((link) => link.getAttribute("href"))).toEqual(["#range"]);
    expect(container.querySelector("#editorial")).toBeNull();
  });

  it("lists the record's fact sentences when it has no editorial, in the split opener's panel", () => {
    const { container } = render({ ...PAGE, facts: [...PAGE.facts, "Χειροποίητες ακμές"] });
    expect([...container.querySelectorAll(".fb-tile-opener__panel .fb-collection-notes li")].map((item) => item.textContent)).toEqual(["Χειροποίητες ακμές"]);
  });
});

describe("the band and the photographs", () => {
  it("lays a landscape photograph across the page with its caption", () => {
    const { container } = render(PAGE);
    const band = container.querySelector(".fb-tile-band") as HTMLElement;

    expect(band.querySelector("img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής w");
    expect(band).toHaveTextContent("Λεζάντα ζώνης");
  });

  it("shows the other photographs as a row in a labelled region the keyboard can scroll, each with what it shows", () => {
    const { container } = render(PAGE);
    const photos = container.querySelector("#photos") as HTMLElement;
    const row = within(photos).getByRole("region", { name: "Σειρά φωτογραφιών" });

    expect(within(photos).getByRole("heading", { level: 2 })).toHaveTextContent("Φωτογραφίες");
    expect(row.querySelectorAll("li img")).toHaveLength(2);
    expect(row).toHaveAttribute("tabindex", "0");
    expect(photos).toHaveTextContent("Πλακάκι δοκιμής c2");
    fireEvent.click(within(photos).getByRole("radio", { name: "Πλέγμα" }));
    expect(within(photos).queryByRole("region")).toBeNull();
    expect(photos.querySelectorAll("li img")).toHaveLength(2);
  });

  it("switches between the row and the grid by a radio group that the arrow keys move", () => {
    const { container } = render(PAGE);
    const photos = container.querySelector("#photos") as HTMLElement;
    const group = within(photos).getByRole("radiogroup", { name: "Προβολή φωτογραφιών" });
    const row = within(group).getByRole("radio", { name: "Σειρά" });
    const grid = within(group).getByRole("radio", { name: "Πλέγμα" });

    expect(row).toHaveAttribute("aria-checked", "true");
    expect(photos).not.toHaveClass("fb-tile-photos--grid");
    row.focus();
    fireEvent.keyDown(row, { key: "ArrowRight" });
    expect(grid).toHaveAttribute("aria-checked", "true");
    expect(grid).toHaveFocus();
    expect(photos).toHaveClass("fb-tile-photos--grid");
    fireEvent.click(row);
    expect(photos).not.toHaveClass("fb-tile-photos--grid");
  });

  it("leaves the band and the row out when the record has no photograph for them", () => {
    const { container } = render({ ...PAGE, media: { hero: tall("hero"), card: tall("hero") } });

    expect(container.querySelector(".fb-tile-band")).toBeNull();
    expect(container.querySelector("#photos")).toBeNull();
  });
});

describe("files, showrooms, similar collections and the enquiry", () => {
  it("keeps the files with the technical data in one closed disclosure, beside the showrooms", () => {
    const { container } = render(PAGE);
    const documents = container.querySelector("#documents") as HTMLElement;
    const toggle = within(documents).getByRole("button", { name: "Τεχνικά χαρακτηριστικά" });

    expect(documents.querySelector(".ad-downloads")).not.toBeNull();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(within(documents).getByRole("region", { name: "Τεχνικά χαρακτηριστικά" })).toBeInTheDocument();
    expect(container.querySelector("#showrooms a")).toHaveAttribute("href", "/showrooms");
  });

  it("leaves the files out for a record without them, keeping the showrooms", () => {
    const { container } = render({ ...PAGE, downloads: [], technical: undefined });
    expect(container.querySelector("#documents")).toBeNull();
    expect(container.querySelector("#showrooms")).not.toBeNull();
  });

  it("offers the similar collections as cards, each linked by its name, with what it counts of itself", () => {
    const { container } = render(PAGE, { similar: [other("a", "stone"), other("b", null)] });
    const similar = container.querySelector("#similar") as HTMLElement;

    expect(within(similar).getByRole("heading", { level: 2 })).toHaveTextContent("Παρόμοιες συλλογές");
    expect([...similar.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(["/collections/a", "/collections/b"]);
    expect([...(similar.querySelector(".ad-facts")?.querySelectorAll("li") ?? [])].map((item) => item.textContent)).toEqual(["2 χρώματα", "2 πάχη"]);
    // Two collections stand as horizontal cards, so that the row is not left nearly empty: each photograph fetched for
    // its 160px column, and on a phone, where similar collections stand two across, for half the column.
    expect(similar.querySelector(".fb-tile-similar__grid--few")).not.toBeNull();
    for (const image of similar.querySelectorAll("img")) expect(image).toHaveAttribute("sizes", "(min-width: 761px) 160px, calc(50vw - 23px)");
  });

  it("lays three or more similar collections four across, each image fetched for a quarter of the page (A-21)", () => {
    const { container } = render(PAGE, { similar: [other("a", "stone"), other("b", null), other("c", null)] });
    const similar = container.querySelector("#similar") as HTMLElement;
    expect(similar.querySelector(".fb-tile-similar__grid--few")).toBeNull();
    for (const image of similar.querySelectorAll("img")) expect(image).toHaveAttribute("sizes", SIMILAR_SIZES);
  });

  it("states the showrooms in the words Home states them, read from the one place both read", () => {
    const words = elMessages.site.showrooms;
    const { container } = render(PAGE);
    const showrooms = container.querySelector("#showrooms") as HTMLElement;

    expect(showrooms.querySelector(".kicker")).toHaveTextContent(words.destinations);
    expect(within(showrooms).getByRole("link")).toHaveTextContent(words.planVisit);
    cleanup();
    const room = { id: "room", name: "Showroom δοκιμής", address: ["Οδός 1"], href: "/showrooms/room", photo: null };
    const home = renderClient(<ShowroomsSection showrooms={[room]} />).container;
    expect(home.querySelector(".kicker")).toHaveTextContent(words.destinations);
    expect(home.querySelector("a")).toHaveTextContent(words.planVisit);
  });

  it("states the enquiry once, as the form at the end of the page", () => {
    const { container } = render(PAGE);

    expect(container.querySelectorAll("#enquiry")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { name: /Ρωτήστε για το/ })).toHaveLength(1);
    expect(container.querySelector("main > :last-child")).toHaveAttribute("id", "enquiry");
  });

  it("leads no link to \"#\" or to the shared «not built» page", () => {
    for (const view of [PAGE, { ...MINIMAL, category: "tiles" }]) {
      const { container } = render(view, { similar: [other("a", "stone")] });
      const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
      expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
      cleanup();
    }
  });
});
