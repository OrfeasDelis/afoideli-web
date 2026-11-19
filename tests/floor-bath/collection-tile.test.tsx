// @vitest-environment jsdom
// The tile layout (round 15): a tiles record's collection page in the order of the reference collection page the user
// chose, in this site's own design. The opener on the hero with the one h1 and the one action on a solid panel; the about
// split with what the head stated; a landscape band; the other photographs as a row or a grid by the visitor's choice; the
// range band on a light ground, its tabs and slabs working with the keyboard; files beside the showrooms; similar
// collections with what each counts; the enquiry once. Every other family keeps the standard template.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import type { CollectionView, ImageView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { collection, FITTINGS, KITCHEN, MINIMAL, photo, TILE } from "./collection-fixtures";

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
const rangePanel = (container: HTMLElement): HTMLElement => within(container.querySelector("#range") as HTMLElement).getByRole("tabpanel");

describe("which layout a record takes", () => {
  it("gives a tiles record the tile layout and every other family the standard template, by the record's category", () => {
    expect(render(PAGE).container.querySelector("main.fb-collection.fb-collection--tile")).not.toBeNull();
    cleanup();
    for (const view of [FITTINGS, KITCHEN, MINIMAL]) {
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
    // A brand the prototype has no page for is named, never linked to the shared «not built» page.
    expect(opener.querySelector(".fb-tile-opener__panel .kicker")).toHaveTextContent("Brand Test");
    expect(opener.querySelector(".fb-tile-opener__panel .kicker a")).toBeNull();
    expect(opener.querySelector(".fb-tile-opener__lead")).toHaveTextContent(PAGE.intro);
    expect(opener.querySelectorAll(".ad-btn--primary")).toHaveLength(1);
    expect(opener.querySelector(".ad-btn--primary")).toHaveTextContent("Ζητήστε δείγματα");
    expect(opener.querySelector(".ad-btn--primary")).toHaveAttribute("href", "#enquiry");
    expect(within(opener).getByRole("button", { pressed: false })).toBeInTheDocument();
  });

  it("lays the hero to the window's edges under the panel, and names what it shows below it", () => {
    const { container } = render(PAGE);
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;

    expect(opener.querySelector(".fb-tile-opener__media img")).toHaveAttribute("alt", PAGE.media.hero?.alt);
    expect(opener.querySelector(".fb-tile-opener__panel img")).toBeNull();
    expect(opener.querySelector(".fb-tile-opener__shown")).toHaveTextContent("Πλακάκι δοκιμής c1");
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
  it("says what the head stated: the facts, the photograph beside them with its caption", () => {
    const { container } = render(PAGE);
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

  it("lists the record's fact sentences when it has no editorial", () => {
    const { container } = render({ ...PAGE, facts: [...PAGE.facts, "Χειροποίητες ακμές"] });
    expect([...container.querySelectorAll("#about .fb-collection-notes li")].map((item) => item.textContent)).toEqual(["Χειροποίητες ακμές"]);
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

describe("the range band", () => {
  it("is a light band whose tabs name what the record has, one panel shown at a time", () => {
    const { container } = render(PAGE);
    const range = container.querySelector("#range") as HTMLElement;
    const tabs = within(range).getAllByRole("tab");

    expect(range).toHaveClass("fb-tile-range");
    expect(within(range).getByRole("tablist")).toHaveAccessibleName("Χρώματα και επιφάνειες");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Χρώματα", "Μεγέθη και πάχη"]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(within(range).getAllByRole("tabpanel")).toHaveLength(1);
    expect(rangePanel(container)).toHaveAccessibleName("Χρώματα");
  });

  it("moves between tabs with the arrow keys, Home and End, the tab stop following the choice", () => {
    const { container } = render(PAGE);
    const range = container.querySelector("#range") as HTMLElement;
    const [colours, sizes] = within(range).getAllByRole("tab") as [HTMLElement, HTMLElement];

    colours.focus();
    fireEvent.keyDown(colours, { key: "ArrowRight" });
    expect(sizes).toHaveAttribute("aria-selected", "true");
    expect(sizes).toHaveFocus();
    expect([colours.tabIndex, sizes.tabIndex]).toEqual([-1, 0]);
    expect(rangePanel(container).querySelector("table")).toHaveTextContent("Surface Two");
    fireEvent.keyDown(sizes, { key: "ArrowRight" });
    expect(colours).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(colours, { key: "End" });
    expect(sizes).toHaveFocus();
    fireEvent.keyDown(sizes, { key: "Home" });
    expect(colours).toHaveFocus();
  });

  it("chooses a colour by its slab and shows that colour's sizes and codes on the chosen surface", () => {
    const { container } = render(PAGE);
    const panel = rangePanel(container);
    const slabs = within(panel).getByRole("radiogroup", { name: /Χρώμα/ });

    expect(within(slabs).getByRole("radio", { name: /Option c1/ })).toHaveAttribute("aria-checked", "true");
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-001");
    fireEvent.click(within(slabs).getByRole("radio", { name: /Option c2/ }));
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-002");
    expect(slabs).toHaveTextContent("Κατόπιν ερωτήματος");
  });

  it("shows each slab in the chosen surface's material image, and none for a pair without one", () => {
    const { container } = render(PAGE);
    const panel = rangePanel(container);
    const images = (): (string | null)[] => [...panel.querySelectorAll(".ad-swatch")].map((swatch) => swatch.querySelector("img")?.getAttribute("src") ?? null);

    expect(images().map((src) => src?.includes("m-c1-s1") || src?.includes("m-c2-s1"))).toEqual([true, true]);
    fireEvent.click(within(panel).getByRole("radio", { name: "Surface Two" }));
    expect(images()[0]).toContain("m-c1-s2");
    expect(images()[1]).toBeNull();
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-003");
  });

  it("shows the colours as plain slabs and the surfaces in their own tab when no material image ties them", () => {
    const { container } = render({ ...PAGE, material: {}, formats: {} });
    const range = container.querySelector("#range") as HTMLElement;

    expect(within(range).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Χρώματα", "Επιφάνειες"]);
    expect(within(rangePanel(container)).queryAllByRole("radio")).toEqual([]);
    expect(rangePanel(container).querySelectorAll(".fb-tile-slab img")).toHaveLength(2);
    fireEvent.click(within(range).getByRole("tab", { name: "Επιφάνειες" }));
    expect(rangePanel(container)).toHaveTextContent("Ανάγλυφη επιφάνεια");
  });

  it("shows the system's placeholder for a colour without an image, and the colours by name when none has one", () => {
    const one: CollectionView = { ...PAGE, material: {}, formats: {}, colours: TILE.colours.map((colour, index) => (index === 1 ? { ...colour, swatch: null } : colour)) };
    const { container } = render(one);
    expect(rangePanel(container).querySelectorAll(".ad-media--empty")).toHaveLength(1);
    cleanup();
    const none = { ...one, colours: one.colours.map((colour) => ({ ...colour, swatch: null })) };
    const names = render(none).container;
    expect(rangePanel(names).querySelector(".ad-media--empty")).toBeNull();
    expect(rangePanel(names)).toHaveTextContent("Option c1");
  });

  it("is left out with no tabs for a record with no range data", () => {
    const { container } = render({ ...MINIMAL, category: "tiles" });
    expect(container.querySelector("#range")).toBeNull();
    expect(container.querySelector('[role="tablist"]')).toBeNull();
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
