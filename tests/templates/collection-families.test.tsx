// @vitest-environment jsdom
// Five families (sanitary ware, accessories, radiators, wellness, kitchens) as their collection pages render
// (components/templates/collection): each record takes its family's layout by its category alone (the registry in
// model.ts), shows a section only when it has data for it, and makes the same page in Greek and in English. Sanitary
// ware takes the fittings layout with its products grouped by piece and a long finish list shortened to twelve;
// accessories take it with one grid as many across as the series has pieces, and the still life in the head; radiators
// take the tile layout with their products grouped by piece, a group without photographs listed by name; wellness
// takes the tile layout, its materials on the band and its models as cards; kitchens take a layout of their own, the
// opener and the compositions first. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { HEAD_PHOTO_SIZES, HEAD_PHOTO_SIZES_EARLY } from "@/components/templates/collection/fittings/model";
import type { CollectionView, OptionView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, FITTINGS, KITCHEN, photo } from "./collection-fixtures";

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

const finish = (id: string): OptionView => ({ id, name: `Finish ${id}`, swatch: `/media/test/${id}.webp`, status: "documented" });
const finishes = (count: number): readonly OptionView[] => Array.from({ length: count }, (_, index) => finish(`c${index + 1}`));
const render = (view: CollectionView, locale: Lang = "el") => renderClient(<CollectionPage collection={view} />, { locale });
const products = (container: HTMLElement): HTMLElement => container.querySelector("#products") as HTMLElement;

/** A sanitary record: a designer, 27 ceramic finishes, washbasins, WCs, a bidet and a cover. */
const SANITARY_PAGE: CollectionView = collection({
  name: "Σειρά υγιεινής δοκιμής",
  category: "sanitary",
  intro: "Εισαγωγή της σειράς υγιεινής δοκιμής.",
  facts: ["Σχέδιο Designer Test"],
  keyFacts: [
    { label: "Σχεδιαστής", value: "Designer Test" },
    { label: "Κεραμικά φινιρίσματα", value: "27" },
  ],
  colours: finishes(27),
  media: { hero: photo("hero", { width: 2000, height: 1357 }), card: photo("card", { width: 1086, height: 1600 }) },
  products: {
    items: [
      card("w1", { name: "Wall-hung toilet", type: "Κρεμαστές λεκάνες και μπιντέ" }),
      card("b1", { name: "Wall-hung one hole bidet", type: "Κρεμαστές λεκάνες και μπιντέ" }),
      card("n1", { name: "Countertop basin 62", type: "Επικαθήμενος νιπτήρας", imageMode: "isolated" }),
      card("o1", { name: "Soft-close cover", type: "Κάλυμμα" }),
    ],
    total: 4,
  },
});

describe("sanitary ware", () => {
  it("takes the fittings layout by its category alone", () => {
    const { container } = render(SANITARY_PAGE);
    expect(container.querySelector("main.fb-collection.fb-collection--fittings")).not.toBeNull();
    expect(container.querySelector(".fb-collection-head")).toBeNull();
  });

  it("groups the products by piece, washbasin, WC, bidet, the rest last, with jumps named by type", () => {
    const { container } = render(SANITARY_PAGE);
    const groups = [...products(container).querySelectorAll(".fb-fit-group")].map((group) => [group.id, group.querySelector("h3")?.textContent]);
    expect(groups).toEqual([
      ["products-basin", "Νιπτήρας"],
      ["products-wc", "Λεκάνη"],
      ["products-bidet", "Μπιντέ"],
      ["products-other", "Άλλα είδη"],
    ]);
    expect(within(products(container)).getByRole("navigation", { name: "Προϊόντα ανά είδος" })).toBeInTheDocument();
    expect(within(products(container).querySelector("#products-bidet") as HTMLElement).getByRole("link", { name: "Wall-hung one hole bidet" })).toBeInTheDocument();
  });

  it("states the designer once, under the name, and leaves the finishes' count to the list", () => {
    const { container } = render(SANITARY_PAGE);
    const head = container.querySelector(".fb-fit-head") as HTMLElement;
    expect(head.querySelector(".fb-fit-head__designer")).toHaveTextContent("Designer Test");
    expect(head.querySelector(".fb-collection-notes")).toBeNull();
    expect([...head.querySelectorAll(".fb-collection-facts dt")].map((term) => term.textContent)).toEqual(["Προϊόντα"]);
  });

  it("lists the first twelve finishes and holds the rest behind «Εμφάνιση όλων (27)», which shows them in place", () => {
    const { container } = render(SANITARY_PAGE);
    const list = container.querySelector(".fb-fit-finishes") as HTMLElement;
    const rest = list.querySelector(".fb-fit-finishes__rest") as HTMLElement;
    const more = within(list).getByRole("button", { name: "Εμφάνιση όλων (27)" });

    expect(list.querySelectorAll(".fb-fit-finishes__list:not(.fb-fit-finishes__rest) > li")).toHaveLength(12);
    expect(rest.querySelectorAll("li")).toHaveLength(15);
    expect(rest).not.toBeVisible();
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(more).toHaveAttribute("aria-controls", rest.id);

    fireEvent.click(more);
    expect(rest).toBeVisible();
    expect(more).toHaveAttribute("aria-expanded", "true");
  });

  it("puts the head's photograph right under the name when nothing opens the page, so a phone's first view holds it", () => {
    const square = photo("hero", { width: 1200, height: 1162 });
    const view = { ...SANITARY_PAGE, media: { hero: square, card: photo("card", { width: 1200, height: 1586 }), portraits: [photo("p1"), photo("p2")] as const } };
    const { container } = render(view);
    const grid = container.querySelector(".fb-fit-head__grid") as HTMLElement;
    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect([...grid.children].map((child) => child.className.split(" ")[0])).toEqual(["fb-fit-head__title", "fb-tile-figure", "fb-fit-head__body"]);
    expect(grid.querySelector("figure img")).toHaveAttribute("alt", square.alt);
    expect(container.querySelectorAll("#photos li")).toHaveLength(3);
  });

  it("stands a sanitary head with a photograph in two columns from 761px, under an opener too, its slot drawn for it; a taps head as round 15 drew it", () => {
    const square = photo("hero", { width: 1200, height: 1162 });
    const first = render({ ...SANITARY_PAGE, media: { hero: square, card: photo("card", { width: 1200, height: 1586 }), portraits: [photo("p1"), photo("p2")] as const } });
    expect(first.container.querySelector(".fb-fit-head")).toHaveClass("fb-fit-head--early");
    expect(first.container.querySelector(".fb-fit-head__figure img")?.getAttribute("sizes")).toBe(HEAD_PHOTO_SIZES_EARLY);
    cleanup();
    const opened = render(SANITARY_PAGE);
    expect(opened.container.querySelector(".fb-fit-opener")).not.toBeNull();
    expect(opened.container.querySelector(".fb-fit-head")).toHaveClass("fb-fit-head--early");
    expect(opened.container.querySelector(".fb-fit-head__figure img")?.getAttribute("sizes")).toBe(HEAD_PHOTO_SIZES_EARLY);
    cleanup();
    const taps = render({ ...SANITARY_PAGE, category: "taps" });
    expect(taps.container.querySelector(".fb-fit-head__figure img")?.getAttribute("sizes")).toBe(HEAD_PHOTO_SIZES);
    expect(taps.container.querySelector(".fb-fit-head")).not.toHaveClass("fb-fit-head--early");
  });

  it("names the list by a note every finish shares, once, and repeats it under no finish", () => {
    const shared = "Φινιρίσματα κεραμικού νιπτήρα";
    const { container } = render({ ...SANITARY_PAGE, colours: finishes(3).map((option) => ({ ...option, note: shared })) });
    const list = container.querySelector(".fb-fit-finishes") as HTMLElement;
    expect(list.querySelector("h2")).toHaveTextContent(shared);
    expect(list.querySelectorAll(".fb-fit-finish__note")).toHaveLength(0);
  });

  it("lists twelve finishes or fewer whole, with no button: a taps head is drawn as before", () => {
    const { container } = render({ ...SANITARY_PAGE, colours: finishes(12) });
    expect(container.querySelectorAll(".fb-fit-finishes li")).toHaveLength(12);
    expect(container.querySelector(".fb-fit-finishes__rest")).toBeNull();
    expect(container.querySelector(".fb-fit-finishes__more")).toBeNull();
    cleanup();
    const taps = render(FITTINGS);
    expect(taps.container.querySelector(".fb-fit-index")).toBeNull();
    expect(taps.container.querySelector(".fb-fit-finishes__more")).toBeNull();
  });

  it("leaves out a section it has no data for: no finishes, no products", () => {
    const { container } = render({ ...SANITARY_PAGE, colours: [], products: { items: [], total: 0 } });
    expect(container.querySelector(".fb-fit-finishes")).toBeNull();
    expect(container.querySelector("#products")).toBeNull();
    expect(container.querySelector("main > :last-child")).toHaveAttribute("id", "enquiry");
  });

  it("makes the same page in English: the same groups, the same counts, its own words", () => {
    const greek = render(SANITARY_PAGE);
    const shape = (container: HTMLElement) => ({
      groups: [...products(container).querySelectorAll(".fb-fit-group")].map((group) => [group.id, group.querySelectorAll(".fb-fit-cell").length]),
      finishes: container.querySelectorAll(".fb-fit-finishes li").length,
      sections: [...container.querySelectorAll("main section[id]:not(.fb-fit-group)")].map((section) => section.id),
    });
    const el = shape(greek.container);
    cleanup();
    const english = render(SANITARY_PAGE, "en");
    expect(shape(english.container)).toEqual(el);
    expect(within(products(english.container)).getByRole("navigation", { name: "Products by type" })).toBeInTheDocument();
    expect(within(english.container.querySelector(".fb-fit-finishes") as HTMLElement).getByRole("button", { name: "Show all (27)" })).toBeInTheDocument();
    expect(products(english.container).querySelector("#products-wc h3")).toHaveTextContent("WC");
  });
});

/** An accessories series: a still life as its hero and card, three pieces whose finishes have no image. */
const SERIES: CollectionView = collection({
  name: "SERIES",
  category: "accessories",
  intro: "Εισαγωγή της σειράς αξεσουάρ δοκιμής.",
  facts: ["Υλικό δοκιμής", "3 προϊόντα"],
  media: { hero: photo("still", { width: 1600, height: 1200 }), card: photo("still", { width: 1600, height: 1200 }) },
  products: {
    items: ["a", "b", "c"].map((id) =>
      card(id, { name: `SERIES ${id.toUpperCase()}`, type: "Αξεσουάρ δοκιμής", imageMode: "isolated", finishes: [{ name: "Sand / White", swatch: null }, { name: "Black / Black", swatch: null }] }),
    ),
    total: 3,
  },
});

describe("accessories", () => {
  it("set a series' pictured pieces as cells, as many across as they are, and a piece without a photograph as a line under them", () => {
    const items = SERIES.products.items.map((item) => (item.id === "b" ? { ...item, image: null } : item));
    const { container } = render({ ...SERIES, products: { items, total: 3 } });
    expect(products(container).querySelector(".fb-fit-grid")).toHaveClass("fb-fit-grid--2");
    expect([...products(container).querySelectorAll(".fb-fit-cell h3 a")].map((link) => link.textContent)).toEqual(["SERIES A", "SERIES C"]);
    expect([...products(container).querySelectorAll(".fb-line h3 a")].map((link) => link.textContent)).toEqual(["SERIES B"]);
    expect(products(container).querySelector(".ad-media--empty")).toBeNull();
  });

  it("take the fittings layout by their category, the still life in the head beside the words, not across the window", () => {
    const { container } = render(SERIES);
    expect(container.querySelector("main.fb-collection--fittings")).not.toBeNull();
    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect(container.querySelector(".fb-fit-head__figure img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής still");
    expect(container.querySelector("#photos")).toBeNull();
  });

  it("show the series in one grid, three across for three pieces, with no band, no index, the names at h3", () => {
    const { container } = render(SERIES);
    const grid = products(container).querySelector(".fb-fit-grid") as HTMLElement;
    expect(grid).toHaveClass("fb-fit-grid--3");
    expect(products(container).querySelector(".fb-fit-group, .fb-fit-index")).toBeNull();
    expect([...grid.querySelectorAll("h3 a")].map((link) => link.textContent)).toEqual(["SERIES A", "SERIES B", "SERIES C"]);
    expect(grid.querySelector("img")?.getAttribute("sizes")).toContain("32vw");
  });

  it("name how many finishes each piece comes in when none has an image", () => {
    const { container } = render(SERIES);
    expect([...products(container).querySelectorAll(".fb-fit-dots--count")].map((count) => count.textContent)).toEqual(["2 φινιρίσματα", "2 φινιρίσματα", "2 φινιρίσματα"]);
  });

  it("keep the grid's own columns for four pieces and more", () => {
    const four = { ...SERIES, products: { items: ["a", "b", "c", "d"].map((id) => card(id)), total: 4 } };
    expect(products(render(four).container).querySelector(".fb-fit-grid")).not.toHaveClass("fb-fit-grid--3");
  });

  it("make the same page in English", () => {
    const shape = (container: HTMLElement) => ({
      cells: products(container).querySelectorAll(".fb-fit-cell").length,
      sections: [...container.querySelectorAll("main section[id]")].map((section) => section.id),
      figure: container.querySelectorAll(".fb-fit-head__figure").length,
    });
    const el = shape(render(SERIES).container);
    cleanup();
    const english = render(SERIES, "en");
    expect(shape(english.container)).toEqual(el);
    expect(products(english.container).querySelector(".fb-fit-dots--count")).toHaveTextContent("2 finishes");
  });
});

/** A radiator collection: a landscape hero, glazes, a radiator and two accessories, none of them photographed. */
const RADIATORS: CollectionView = collection({
  name: "RADIATOR TEST",
  category: "radiators",
  intro: "Εισαγωγή του θερμαντικού σώματος δοκιμής.",
  keyFacts: [{ label: "Σχεδιαστής", value: "Designer Test" }],
  colours: ["g1", "g2", "g3"].map((id) => ({ id, name: `Glaze ${id}`, swatch: `/media/test/${id}.webp`, status: "documented" as const, group: "Υαλώματα" })),
  media: { hero: photo("hero", { width: 1600, height: 1200 }), card: photo("card", { width: 1151, height: 1600 }), portraits: [photo("p1", { width: 1084, height: 1600 }), photo("p2", { width: 1084, height: 1600 })] },
  products: {
    items: [
      card("shelf", { name: "SHELF - test finish", type: "Ράφι", image: null }),
      card("radiator", { name: "RADIATOR TEST Electric h.140", type: "Ηλεκτρικό θερμαντικό σώμα", image: null }),
      card("thermostat", { name: "Thermostat test", type: "Θερμοστάτης", image: null }),
    ],
    total: 3,
  },
});

describe("radiators", () => {
  it("take the tile layout by their category: the opener, the about split, the glazes on the band", () => {
    const { container } = render(RADIATORS);
    expect(container.querySelector("main.fb-collection--tile")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener--wide")).not.toBeNull();
    expect(container.querySelector("#range h2")).toHaveTextContent("Υαλώματα");
  });

  it("group the radiators before the other items, each group listed by name while none of its products has a photograph", () => {
    const { container } = render(RADIATORS);
    const groups = [...products(container).querySelectorAll(".fb-fit-group")];
    expect(groups.map((group) => [group.id, group.querySelector("h3")?.textContent])).toEqual([
      ["products-radiator", "Θερμαντικό σώμα"],
      ["products-other", "Άλλα είδη"],
    ]);
    expect(products(container).querySelector(".ad-media--empty")).toBeNull();
    expect([...(groups[1]?.querySelectorAll(".fb-line h4 a") ?? [])].map((link) => link.textContent)).toEqual(["SHELF - test finish", "Thermostat test"]);
  });

  it("draw a mixed group's pictured products as cells and the rest as lines under them, each in the record's order, with no empty frame", () => {
    const items = [
      card("shelf", { name: "SHELF - test finish", type: "Ράφι", image: photo("shelf") }),
      card("rail", { name: "TOWEL RAIL test", type: "Κρεμάστρα", image: null }),
      card("radiator", { name: "RADIATOR TEST Electric h.140", type: "Ηλεκτρικό θερμαντικό σώμα", image: photo("radiator") }),
      card("thermostat", { name: "Thermostat test", type: "Θερμοστάτης", image: photo("thermostat") }),
      card("wireless", { name: "Wireless test", type: "Θερμοστάτης", image: null }),
    ];
    const { container } = render({ ...RADIATORS, products: { items, total: items.length } });
    const other = products(container).querySelector("#products-other") as HTMLElement;
    expect([...other.querySelectorAll(".fb-fit-cell h4 a")].map((link) => link.textContent)).toEqual(["SHELF - test finish", "Thermostat test"]);
    expect([...other.querySelectorAll(".fb-line h4 a")].map((link) => link.textContent)).toEqual(["TOWEL RAIL test", "Wireless test"]);
    // The lines stand under the cells, inside the group, whose count names every product.
    expect(other.querySelector(".fb-fit-grid + .fb-lines")).not.toBeNull();
    expect(other.querySelector(".fb-fit-group__count")).toHaveTextContent("4");
    expect(products(container).querySelector("#products-radiator .fb-fit-cell")).not.toBeNull();
    expect(products(container).querySelector(".ad-media--empty")).toBeNull();
  });

  it("list a tile record's product without a picture by name under the cards, never as an empty frame (round 17, wave 4: Pierre Vive's skirting)", () => {
    const tile = collection({ category: "tiles", products: { items: [card("t1"), card("t2", { name: "Skirting test", type: "Σοβατεπί", image: null }), card("t3")], total: 3 } });
    const { container } = render(tile);
    expect([...products(container).querySelectorAll(".fb-collection-grid .ad-card__name a")].map((link) => link.textContent)).toEqual(["Product t1", "Product t3"]);
    expect(products(container).querySelector(".fb-collection-grid + .fb-lines .fb-line h3 a")).toHaveTextContent("Skirting test");
    expect(products(container).querySelector(".ad-media--empty")).toBeNull();
  });

  it("leave a tile record's products as cards", () => {
    const tile = collection({ category: "tiles", products: { items: [card("t1")], total: 1 } });
    const { container } = render(tile);
    expect(products(container).querySelector(".fb-collection-grid")).not.toBeNull();
    expect(products(container).querySelector(".fb-fit-group")).toBeNull();
  });

  it("make the same page in English", () => {
    const shape = (container: HTMLElement) => ({
      groups: [...products(container).querySelectorAll(".fb-fit-group")].map((group) => [group.id, group.querySelectorAll(".fb-line").length]),
      sections: [...container.querySelectorAll("main section[id]:not(.fb-fit-group)")].map((section) => section.id),
    });
    const el = shape(render(RADIATORS).container);
    cleanup();
    const english = render(RADIATORS, "en");
    expect(shape(english.container)).toEqual(el);
    expect(products(english.container).querySelector("#products-radiator h3")).toHaveTextContent("Radiator");
  });
});

/** A wellness collection: a near-square hero, materials, four models drawn on a plain ground. */
const WELLNESS: CollectionView = collection({
  name: "WELLNESS TEST",
  category: "wellness",
  intro: "Εισαγωγή της σειράς wellness δοκιμής.",
  keyFacts: [{ label: "Σχεδιαστής", value: "Designer Test" }],
  colours: ["m1", "m2"].map((id) => ({ id, name: `Material ${id}`, swatch: `/media/test/${id}.webp`, status: "documented" as const, group: "Υλικά" })),
  media: { hero: photo("hero", { width: 1600, height: 1473 }), card: photo("hero", { width: 1600, height: 1473 }), portraits: [photo("p1", { width: 1150, height: 1600 }), photo("p2", { width: 1600, height: 1470 })] },
  products: { items: ["h", "s", "sh", "spa"].map((id) => card(id, { name: `Model ${id.toUpperCase()}`, imageMode: "isolated" })), total: 4 },
});

describe("wellness", () => {
  it("takes the tile layout by its category: a split opener for a near-square hero, carrying the facts", () => {
    const { container } = render(WELLNESS);
    expect(container.querySelector("main.fb-collection--tile")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener--split .fb-collection-facts")).not.toBeNull();
  });

  it("shows its materials on the band under their own word, and its models as cards of four", () => {
    const { container } = render(WELLNESS);
    expect(container.querySelector("#range h2")).toHaveTextContent("Υλικά");
    expect(container.querySelectorAll("#range .fb-tile-slab")).toHaveLength(2);
    expect(products(container).querySelectorAll(".fb-collection-grid .ad-card")).toHaveLength(4);
    expect(products(container).querySelector(".fb-fit-group")).toBeNull();
  });

  it("makes the same page in English", () => {
    const sections = (container: HTMLElement) => [...container.querySelectorAll("main section[id]")].map((section) => section.id);
    const el = sections(render(WELLNESS).container);
    cleanup();
    expect(sections(render(WELLNESS, "en").container)).toEqual(el);
  });
});

/** A kitchen with a 2:1 hero, an editorial and a card photograph besides. */
const KITCHEN_PAGE: CollectionView = {
  ...KITCHEN,
  media: { hero: photo("hero", { width: 1600, height: 800 }), card: photo("card", { width: 960, height: 1200 }) },
  editorial: { title: "Τι είναι η κουζίνα δοκιμής;", body: "Κείμενο δοκιμής.", image: photo("ed", { width: 1200, height: 800 }) },
};

describe("kitchens", () => {
  it("take the kitchen layout by their category: the hero across the window, the appointment in its panel", () => {
    const { container } = render(KITCHEN_PAGE);
    expect(container.querySelector("main.fb-collection--kitchen")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener--wide")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener__panel .ad-btn--primary")).toHaveTextContent("Κλείστε ραντεβού");
    expect(container.querySelector(".fb-collection-head")).toBeNull();
  });

  it("put the compositions first, then the door types and the collection's words with its facts, the files, the enquiry last", () => {
    const { container } = render(KITCHEN_PAGE);
    const ids = [...container.querySelectorAll("main section[id]")].map((section) => section.id);
    expect(ids).toEqual(["products", "range", "about", "documents", "showrooms", "enquiry"]);
    expect([...container.querySelectorAll(".section-nav a")].map((link) => link.getAttribute("href"))).toEqual(["#products", "#range", "#about", "#documents"]);
    expect(container.querySelector("#about h2")).toHaveTextContent("Τι είναι η κουζίνα δοκιμής;");
    expect([...container.querySelectorAll("#about .fb-collection-facts dt")].map((term) => term.textContent)).toEqual(["Σχεδιασμός", "Συνθέσεις"]);
    expect(container.querySelector("#comp-1 figcaption")).toHaveTextContent("Κουζίνα 1 — σύνθεση με νησίδα");
    expect(container.querySelector("#range [role='radio']")).toBeNull();
  });

  it("make the same page in English", () => {
    const sections = (container: HTMLElement) => [...container.querySelectorAll("main section[id]")].map((section) => section.id);
    const el = sections(render(KITCHEN_PAGE).container);
    cleanup();
    const english = render(KITCHEN_PAGE, "en");
    expect(sections(english.container)).toEqual(el);
    expect(english.container.querySelector(".fb-tile-opener__panel .ad-btn--primary")).toHaveTextContent("Book");
  });
});
