// @vitest-environment jsdom
// Kore, Giant and Crush as content records made by the digest step from the Kronos journal (round 13, task D), through
// the tile layout since round 15: Kore's range in both surfaces with the size and the code of each pair, Giant's textures
// under the journal's word and its one size, Crush's opener, photographs and enquiry only, each with the one line on what
// the source does not give. Then the places that list them: the Kronos brand page (its record's page in every stage since
// round 17, wave 8) and Πλακάκια.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CollectionPage } from "@/components/floor-bath/collection";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { tileItems } from "@/components/prototype/CategoryViews";
import type { FilterItem } from "@/components/ds/FilterBar";
import { getCollection, type CollectionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { recordPages } from "./record-listing";

const NB = " ";
const cardHref = (item: FilterItem): unknown => (item.card as ReactElement<{ readonly href?: string }>).props.href;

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

async function record(slug: string): Promise<CollectionView> {
  const view = await getCollection("el", slug);
  if (view === null) throw new Error(`no record ${slug}`);
  return view;
}

const render = async (slug: string) => renderClient(<CollectionPage collection={await record(slug)} />);
/** The page's sections in document order, the enquiry band last. */
const sectionIds = (container: HTMLElement): string[] => [...container.querySelectorAll("main section[id]")].map((section) => section.id);
const headFacts = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll(".fb-collection-facts > div")].map((fact) => [fact.querySelector("dt")?.textContent ?? "", fact.querySelector("dd")?.textContent ?? ""]);
/** The line on what the source omits: in the about split, or in a split opener's panel (A-09). */
const note = (container: HTMLElement): string | null | undefined => container.querySelector(".fb-tile-about__note, .fb-tile-opener__note")?.textContent;
/** The range band's panel on show. */
const shownPanel = (range: HTMLElement): HTMLElement => within(range).getByRole("tabpanel");

describe("Kore", () => {
  it("states the printed size, counts, thickness and uses, the decors as printed, and asks for samples", async () => {
    const { container } = await render("kronos-kore");

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kore");
    expect(container.querySelector(".fb-tile-opener .kicker a")).toHaveAttribute("href", "/brands/kronos");
    expect([...container.querySelectorAll(".crumb a")].map((link) => link.textContent)).toEqual(["Αρχική", "Πλακάκια", "Bricklane"]);
    expect(headFacts(container)).toEqual([
      ["Μέγεθος", `5x30${NB}cm - 2”x12”`],
      ["Χρώματα", "6"],
      ["Επιφάνειες", "2"],
      ["Πάχος", `8${NB}mm`],
      ["Χρήση", "Δάπεδα · Τοίχοι · Πισίνες · Εξωτερικοί χώροι"],
    ]);
    expect(container.querySelector("#about .fb-collection-notes")).toHaveTextContent("Διακοσμητικά Kurinuki και Rake");
    expect(container.querySelector(".fb-tile-opener .ad-btn--primary")).toHaveTextContent("Ζητήστε δείγματα");
  });

  it("shows the range in both surfaces, each colour's code for the chosen pair, and the size table", async () => {
    const { container } = await render("kronos-kore");
    const range = container.querySelector("#range") as HTMLElement;

    expect(sectionIds(container)).toEqual(["about", "photos", "range", "showrooms", "enquiry"]);
    expect(within(shownPanel(range)).getAllByRole("radio").map((radio) => radio.textContent?.trim())).toEqual(
      expect.arrayContaining(["Kaolin", "Forest", "Natural finish", "GROOVE"]),
    );
    expect(range.querySelector(".ad-formatlist")).toHaveTextContent("KO001");
    fireEvent.click(within(range).getByRole("radio", { name: /GROOVE/ }));
    expect(range.querySelector(".ad-formatlist")).toHaveTextContent("KO007");
    fireEvent.click(within(range).getByRole("tab", { name: "Μεγέθη και πάχη" }));
    const sizes = shownPanel(range);
    expect([...sizes.querySelectorAll("thead th")].map((cell) => cell.textContent)).toEqual(expect.arrayContaining(["Natural finish", "GROOVE"]));
    expect(sizes).toHaveTextContent("5x30 cm - 2”x12”");
  });

  it("says only that technical data and files are not given", async () => {
    const { container } = await render("kronos-kore");

    expect(note(container)).toBe("Τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    expect(container).not.toHaveTextContent("[PLACEHOLDER]");
  });
});

describe("Giant", () => {
  it("shows its eight textures under the journal's word, as printed, with the one size and thickness", async () => {
    const { container } = await render("kronos-giant");
    const range = container.querySelector("#range") as HTMLElement;

    // A split opener carries the facts (A-09): with no photograph left for it, Giant's about split is not drawn.
    expect(sectionIds(container)).toEqual(["range", "showrooms", "enquiry"]);
    expect(range.querySelector("h2")).toHaveTextContent("Υφές");
    expect(within(range).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Υφές", "Μεγέθη και πάχη"]);
    expect(shownPanel(range).querySelectorAll(".fb-tile-slab img")).toHaveLength(8);
    expect(range).toHaveTextContent("NATIVA AURUM VENA");
    expect(range).toHaveTextContent("PIERRE VIVE LOIRE NOBLE");
    expect(headFacts(container)).toEqual([
      ["Μέγεθος", `160x320${NB}cm`],
      ["Υφές", "8"],
      ["Πάχος", `12${NB}mm`],
      ["Χρήση", "Πάγκοι και έπιπλα"],
    ]);
    fireEvent.click(within(range).getByRole("tab", { name: "Μεγέθη και πάχη" }));
    expect(shownPanel(range)).toHaveTextContent("160x320 cm");
    expect(note(container)).toBe("Κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });
});

describe("Crush", () => {
  it("is its opener, its three photographs and the enquiry, with the line on what the source does not give", async () => {
    const { container } = await render("kronos-crush");

    expect(sectionIds(container)).toEqual(["about", "showrooms", "enquiry"]);
    expect(container.querySelector("#range")).toBeNull();
    expect(container.querySelectorAll(".fb-tile-opener__media img, #about img")).toHaveLength(3);
    expect(headFacts(container)).toEqual([["Χρήση", "Δάπεδα"]]);
    expect(container.querySelector(".fb-tile-opener")).toHaveTextContent("CRUSH Nativa Aurum");
    expect(note(container)).toBe("Χρώματα, μεγέθη, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });
});

describe("the pages that list them", () => {
  it("puts Kronos's records on its brand page, Pierre Vive among them since round 17, wave 3, each card at its record's address", async () => {
    const { container } = renderClient((await BrandRecordView({ id: "kronos", locale: "el" })) as ReactElement);
    const section = container.querySelector('[aria-labelledby="brand-collections"]') as HTMLElement;

    // Wave 8 (RD-05): Kronos's collection records, read from the records, in the content layer's order.
    const hrefs = [...section.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(await recordPages({ brand: "kronos" }, "el"));
    expect(hrefs).toContain("/collections/kronos-pierre-vive");
    expect(section).toHaveTextContent("8 υφές");
    expect(section).toHaveTextContent("6 χρώματα");
  });

  it("lists them on Πλακάκια with the listing's filter values, and no card leads to an old demo address", async () => {
    const items = await tileItems("el");

    expect(items.map(cardHref)).toEqual(await recordPages({ category: "tiles" }, "el"));
    expect(items.map(cardHref)).toEqual(expect.arrayContaining(["/collections/kronos-crush", "/collections/kronos-giant", "/collections/kronos-kore", "/collections/kronos-pierre-vive"]));
    expect(items.find((item) => item.id === "kronos-kore")?.values).toEqual({ brand: ["kronos"], look: ["bricklane"], app: ["floor", "wall", "pool", "outdoor"], group: ["brick"], thk: ["8"] });
    expect(items.find((item) => item.id === "kronos-giant")?.values).toMatchObject({ app: ["worktop"], group: ["slab"], thk: ["12"] });
  });

  it("keeps Kore on its sub-category, Bricklane", async () => {
    expect((await tileItems("el", "bricklane")).map(cardHref)).toEqual(await recordPages({ category: "tiles", sub: "bricklane" }, "el"));
    expect((await tileItems("el", "bricklane")).map(cardHref)).toContain("/collections/kronos-kore");
  });

  it("lists them in English at their English addresses, with the same filter values and counts in English (round 17)", async () => {
    const items = await tileItems("en");
    expect(items.map(cardHref)).toEqual((await tileItems("el")).map((item) => `/en${cardHref(item)}`));
    expect(items.map(cardHref)).toContain("/en/collections/florim-glam-luxe");
    expect(items.map((item) => item.values)).toEqual((await tileItems("el")).map((item) => item.values));
    const { container } = renderClient((await BrandRecordView({ id: "kronos", locale: "en" })) as ReactElement, { locale: "en" });
    const section = container.querySelector('[aria-labelledby="brand-collections"]') as HTMLElement;
    expect(section).toHaveTextContent("6 colours");
  });
});
