// @vitest-environment jsdom
// The one collection template (round 13, task B), rendered from fixture views of three product families and a minimal
// record: the sections always come in the one order, an absent section is simply missing, the head states only what the
// record states, there is one h1, the stage's gallery steps with the keyboard, the technical data opens from its one
// disclosure, and a configurator arrives through its slot. Since round 15 tiles take their own layout
// (tests/floor-bath/collection-tile.test.tsx): the template's range, sizes, gallery and documents are tested on RANGED,
// the tile fixture's data under no category; the invariants every layout keeps (one h1, the trail, no dead link) still
// run on TILE too. Taps take the fittings layout since round 15 (tests/floor-bath/collection-fittings.test.tsx): the
// template's product family is tested on FURNITURE, the fittings fixture's data under bathroom furniture, and the invariants
// still run on FITTINGS.
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage, SECTION_ORDER } from "@/components/floor-bath/collection";
import type { CollectionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { FITTINGS, FURNITURE, KITCHEN, MINIMAL, RANGED, TILE } from "./collection-fixtures";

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

const render = (view: CollectionView, extra: Partial<Parameters<typeof CollectionPage>[0]> = {}) => renderClient(<CollectionPage collection={view} {...extra} />);
const sectionIds = (container: HTMLElement): string[] => [...container.querySelectorAll("section.fb-collection-section")].map((section) => section.id);
const navLinks = (container: HTMLElement): (string | null)[] => [...container.querySelectorAll(".section-nav a")].map((link) => link.getAttribute("href"));
const headFacts = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll(".fb-collection-facts > div")].map((fact) => [fact.querySelector("dt")?.textContent ?? "", fact.querySelector("dd")?.textContent ?? ""]);
/** The page's blocks in document order: the head, each section, the enquiry band. */
const blocks = (container: HTMLElement): string[] => [...container.querySelectorAll("main > section")].map((section) => section.id || "head");

/** The declarations of a Floor + Bath stylesheet's first rule for exactly this selector, as written: a style the markup cannot show. */
function ruleOf(file: string, selector: string): string {
  const css = readFileSync(join(import.meta.dirname, "..", "..", "styles", "floor-bath", file), "utf8");
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const block = new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`, "u").exec(css)?.[1];
  if (block === undefined) throw new Error(`${file} has no rule for ${selector}`);
  return block;
}

describe("the collection template, one order for every family", () => {
  it.each([
    ["a record with colours on surfaces, sizes and files", RANGED, ["range", "sizes", "documents"]],
    ["a product family", FURNITURE, ["range", "products"]],
    ["a minimal record", MINIMAL, []],
  ] as const)("renders %s with only the sections its record has data for, in the one order", (_, view, expected) => {
    const { container } = render(view);
    const ids = sectionIds(container);

    expect(ids).toEqual(expected);
    expect(ids).toEqual(SECTION_ORDER.filter((id) => ids.includes(id)));
    expect(blocks(container)).toEqual(["head", ...expected, "enquiry"]);
  });

  it.each([TILE, RANGED, FITTINGS, KITCHEN, MINIMAL])("gives $name one h1, its name, and the trail from Home", (view) => {
    const { container } = render(view);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(view.name);
    expect(container.querySelector(".crumb a")).toHaveTextContent("Αρχική");
  });

  it("links the section nav to each section, and leaves it out when fewer than two sections exist", () => {
    expect(navLinks(render(RANGED).container)).toEqual(["#range", "#sizes", "#documents"]);
    cleanup();
    expect(navLinks(render(MINIMAL).container)).toEqual([]);
  });

  it("puts the configurator slot after the products and before the editorial split", () => {
    const view: CollectionView = { ...FURNITURE, editorial: { title: "Η σειρά δοκιμής", body: "Κείμενο δοκιμής.", image: null } };
    const { container } = render(view, { configurator: { title: "Διαμορφώστε τη σειρά", content: <p>Διαμορφωτής δοκιμής</p> } });

    expect(sectionIds(container)).toEqual(["range", "products", "configurator", "editorial"]);
    expect(within(container.querySelector("#configurator") as HTMLElement).getByText("Διαμορφωτής δοκιμής")).toBeInTheDocument();
  });

  it("shows the open issues of a source under the section nav, as a notice", () => {
    render(RANGED, { openIssues: ["Ο κωδικός T-002 τυπώνεται δύο φορές."] });

    expect(screen.getByText("Σε έλεγχο με τον κατασκευαστή")).toBeInTheDocument();
    expect(screen.getByText("Ο κωδικός T-002 τυπώνεται δύο φορές.")).toBeInTheDocument();
  });
});

describe("the head", () => {
  it("states a record's counts, thickness and use, and asks for samples where it offers them", () => {
    const { container } = render(RANGED);

    expect(headFacts(container)).toEqual([
      ["Χρώματα", "2"],
      ["Πάχος", "6 / 9 mm"],
      ["Χρήση", "Δάπεδα"],
    ]);
    expect(container.querySelector(".fb-collection-head__lead")).toHaveTextContent("Εισαγωγή δοκιμής");
    expect(container.querySelector(".fb-collection-head .ad-btn--primary")).toHaveTextContent("Ζητήστε δείγματα");
    expect(container.querySelector(".fb-collection-head__note")).toBeNull();
  });

  it("states a product family's key facts, its fact sentences and how many products it holds, and asks for information", () => {
    const { container } = render(FURNITURE);

    expect(headFacts(container)).toEqual([
      ["Σχεδιαστής", "Designer Test"],
      ["Προϊόντα", "2"],
    ]);
    expect([...container.querySelectorAll(".fb-collection-notes li")].map((item) => item.textContent)).toEqual(["Όλα τα είδη της σειράς δοκιμής έχουν περιοριστή παροχής"]);
    expect(container.querySelector(".fb-collection-head .ad-btn--primary")).toHaveTextContent("Ζητήστε πληροφορίες για Σειρά δοκιμής");
  });

  it("gives a minimal record its summary, its one photograph and the line on what the source does not give", () => {
    const { container } = render(MINIMAL);

    expect(container.querySelector(".fb-collection-head__lead")).toHaveTextContent(MINIMAL.summary);
    expect(container.querySelectorAll(".fb-collection-figure img")).toHaveLength(1);
    expect(container.querySelector(".ad-gallery")).toBeNull();
    expect(container.querySelector(".fb-collection-facts")).toBeNull();
    expect(container.querySelector(".fb-collection-head__note")).toHaveTextContent("δεν δίνονται στην πηγή");
  });

  it("keeps the save toggle beside the one action", () => {
    const { container } = render(FURNITURE);

    expect(container.querySelectorAll(".fb-collection-head .ad-btn--primary")).toHaveLength(1);
    expect(within(container.querySelector(".fb-collection-head") as HTMLElement).getByRole("button", { pressed: false })).toBeInTheDocument();
  });

  it("shows the photographs as one gallery whose thumbnails, arrow keys and caption follow the choice", () => {
    const { container } = render(RANGED);
    const gallery = container.querySelector(".fb-collection-gallery") as HTMLElement;
    const thumbs = (): (string | null)[] => [...gallery.querySelectorAll(".ad-gallery__thumb")].map((thumb) => thumb.getAttribute("aria-current"));

    expect(thumbs()).toEqual(["true", "false", "false", "false"]);
    expect(container.querySelector(".fb-collection-stage .fb-collection-caption")).toBeNull();
    fireEvent.keyDown(gallery, { key: "ArrowRight" });
    expect(thumbs()).toEqual(["false", "true", "false", "false"]);
    expect(container.querySelector(".fb-collection-stage .fb-collection-caption")).toHaveTextContent("Λεζάντα δοκιμής");
    fireEvent.click(gallery.querySelectorAll(".ad-gallery__thumb")[3] as HTMLElement);
    expect(thumbs()).toEqual(["false", "false", "false", "true"]);
  });
});

describe("the sections", () => {
  it("draws colours on surfaces with material images as the range explorer, with the chosen pair's sizes, codes and the record's legend", () => {
    const { container } = render(RANGED);
    const range = container.querySelector("#range") as HTMLElement;

    expect(range.querySelector(".ad-explorer")).not.toBeNull();
    expect(within(range).getByText("T-001")).toBeInTheDocument();
    expect(range).toHaveTextContent("Grip: αντιολισθηρή εκδοχή");
  });

  it("draws finishes without surfaces as the swatch group, with the three option states", () => {
    const { container } = render(FURNITURE);
    const range = container.querySelector("#range") as HTMLElement;

    expect(range.querySelector(".ad-explorer")).toBeNull();
    expect(within(range).getAllByRole("radio")).toHaveLength(3);
    expect(within(range).getByRole("radio", { name: /Option f2/ })).toHaveAttribute("aria-disabled", "true");
    expect(range).toHaveTextContent("Κατόπιν ερωτήματος");
  });

  it("names a kitchen's door types in one paragraph and shows its compositions in sequence, each at its slug", () => {
    const { container } = render(KITCHEN);

    expect(container.querySelector("#range")).toHaveTextContent("πόρτα με ξύλινο πλαίσιο· λακαρισμένη πόρτα");
    expect(container.querySelector("#range [role='radio']")).toBeNull();
    expect(container.querySelector("#comp-1 figcaption")).toHaveTextContent("Κουζίνα 1 — σύνθεση με νησίδα");
    expect(container.querySelector("#comp-1 figcaption")).toHaveTextContent("Πόρτες δοκιμής Ash");
    expect(container.querySelector(".fb-collection-notes")).toBeNull();
    // Round 17: a kitchen takes the kitchen layout, whose opener's panel holds the one action.
    expect(container.querySelector(".fb-tile-opener__panel .ad-btn--primary")).toHaveTextContent("Κλείστε ραντεβού");
  });

  it("lists the products as model cards, each linked by its name", () => {
    const { container } = render(FURNITURE);
    const cards = container.querySelectorAll("#products article");

    expect(cards).toHaveLength(2);
    expect([...container.querySelectorAll("#products .ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(["/products/p1", "/products/p2"]);
  });

  it("keeps the technical data in one closed disclosure beside the files", () => {
    const { container } = render(RANGED);
    const documents = container.querySelector("#documents") as HTMLElement;
    const toggle = within(documents).getByRole("button", { name: "Τεχνικά χαρακτηριστικά" });

    expect(documents.querySelector(".ad-downloads")).not.toBeNull();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(documents.querySelector(".ad-accordion__panel")).toHaveAttribute("hidden");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(documents.querySelector(".ad-accordion__panel")).not.toHaveAttribute("hidden");
    expect(within(documents).getByRole("region", { name: "Τεχνικά χαρακτηριστικά" })).toBeInTheDocument();
  });

  it("leads no link to \"#\" or to the shared «not built» page", () => {
    for (const view of [TILE, RANGED, FITTINGS, KITCHEN, MINIMAL]) {
      const { container } = render(view);
      const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
      expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
      cleanup();
    }
  });
});

describe("the brand's link in the head's kicker", () => {
  it.each([
    ["the standard template", "collection.css", ".fb-collection-head__title .kicker a"],
    ["the tile layout", "collection-tile-opener.css", ".fb-tile-opener__panel .kicker a"],
    ["the fittings layout", "collection-fittings.css", ".fb-fit-head__title .kicker a"],
  ] as const)("is underlined on %s, so that it is never told from the place beside it by its colour alone", (_, file, selector) => {
    const rule = ruleOf(file, selector);

    expect(rule).toMatch(/text-decoration:\s*underline/u);
    expect(rule).not.toMatch(/text-decoration:\s*none/u);
  });
});
