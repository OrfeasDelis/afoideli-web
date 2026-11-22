// @vitest-environment jsdom
// Round 17, wave 5 (drafts awaiting the owner): bathroom furniture and mirrors take the fittings layout by the record's
// category. A series led by room photographs (Inda Testadura, Zebis Smile) opens on its photograph, names its designer and
// finishes in the head and stands its pieces in one grid; a grid of isolated renders stands in the editorial frame, each
// render trimmed of its own ground once the trim test allows it (fittings/trim.ts); a type line every piece shares is said
// by no cell; a series printed without pieces (Antonio Lupi Street) shows its sheet's configurations, and a mirror series
// (Antonio Lupi Collage) its codes. Every other family keeps its layout. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import { familyOf } from "@/components/floor-bath/collection/model";
import type { CollectionView, OptionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, photo } from "./collection-fixtures";
import { CODES, CONFIGURATIONS } from "./record-tables-fixtures";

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

const render = (view: CollectionView) => renderClient(<CollectionPage collection={view} />);
const name = (id: string): OptionView => ({ id, name: `Finish ${id}`, swatch: null, status: "documented" });
const render16x9 = (id: string) => photo(id, { width: 1600, height: 900 });

/** A series of renders, as Testadura is: a wide room photograph, a designer, finishes by name, washbasins rendered on white. */
const RENDERS: CollectionView = collection({
  name: "Σειρά επίπλων δοκιμής",
  category: "furniture",
  intro: "Εισαγωγή της σειράς δοκιμής.",
  keyFacts: [{ label: "Σχεδιαστής", value: "Studio Test" }],
  colours: ["a", "b", "c"].map(name),
  media: { hero: render16x9("hero"), card: render16x9("card") },
  products: {
    items: [
      card("w1", { name: "WASHBASIN ONE", type: "ΕΝΣΩΜΑΤΩΜΕΝΟΣ ΝΙΠΤΗΡΑΣ", imageMode: "isolated", image: photo("w1", { width: 1600, height: 1428 }) }),
      card("w2", { name: "WASHBASIN TWO", type: "ΝΙΠΤΗΡΑΣ ΑΠΟ ΧΑΛΑΖΙΑ", imageMode: "isolated", image: render16x9("w2") }),
      card("w3", { name: "WASHBASIN THREE", type: "ΕΝΣΩΜΑΤΩΜΕΝΟΣ ΝΙΠΤΗΡΑΣ", imageMode: "isolated", image: null }),
    ],
    total: 3,
  },
});

/** A series of room photographs, as Smile is: every model a room photograph under the same type line. */
const ROOMS: CollectionView = collection({
  name: "Σειρά συνθέσεων δοκιμής",
  category: "furniture",
  media: { hero: photo("hero", { width: 1600, height: 1273 }), card: photo("card", { width: 1600, height: 1297 }) },
  products: {
    items: ["m1", "m2", "m3"].map((id) => card(id, { name: `MODEL ${id}`, type: "ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ", imageMode: "context" })),
    total: 3,
  },
});

describe("the registry", () => {
  it("gives bathroom furniture the fittings layout, its pieces in one grid, its renders in the wide frame and its finishes photographed as samples", () => {
    expect(familyOf("furniture")).toMatchObject({ layout: "fittings", groups: "none", options: "finishes", headSplit: 761, renders: "wide", finishPhotos: "sample" });
  });

  it("gives mirrors the fittings layout, opening on the photograph across the window", () => {
    expect(familyOf("mirrors")).toMatchObject({ layout: "fittings", groups: "none", opens: true, headSplit: 761 });
    expect(familyOf("mirrors").renders ?? "square").toBe("square");
  });

  it("leaves every other family's cells square and its finishes' photographs the product's", () => {
    for (const category of ["taps", "sanitary", "accessories", "radiators", "wellness", "tiles", "kitchens", null]) {
      expect(familyOf(category).renders ?? "square", String(category)).toBe("square");
      expect(familyOf(category).finishPhotos ?? "product", String(category)).toBe("product");
    }
  });
});

describe("a series of renders", () => {
  it("takes the fittings layout: the photograph across the window, the head with the designer and the finishes by name", () => {
    const { container } = render(RENDERS);
    expect(container.querySelector("main.fb-collection--fittings")).not.toBeNull();
    expect(container.querySelector(".fb-fit-opener img")).toHaveAttribute("alt", RENDERS.media.hero?.alt);
    const head = container.querySelector(".fb-fit-head") as HTMLElement;
    expect(head.querySelector(".fb-fit-head__designer")).toHaveTextContent("Studio Test");
    expect(head.querySelector(".fb-fit-finishes__list--names")).not.toBeNull();
  });

  it("stands its pictured renders in the wide frame, inside the trim test, and names the unpictured one in a line", () => {
    const { container } = render(RENDERS);
    const products = container.querySelector("#products") as HTMLElement;
    const grid = products.querySelector(".fb-fit-grid") as HTMLElement;
    expect(grid).toHaveClass("fb-fit-grid--wide");
    expect(grid.closest(".fb-fit-trim")).not.toBeNull();
    expect(grid.querySelectorAll(".fb-fit-cell")).toHaveLength(2);
    expect(grid.querySelectorAll(".ad-media--contain img")).toHaveLength(2);
    expect(within(products).getByRole("link", { name: "WASHBASIN THREE" }).closest(".fb-line")).not.toBeNull();
  });

  it("keeps each cell's type line when the pieces' type lines differ", () => {
    const { container } = render(RENDERS);
    const types = [...container.querySelectorAll("#products .ad-card__type")].map((type) => type.textContent);
    expect(types).toEqual(["ΕΝΣΩΜΑΤΩΜΕΝΟΣ ΝΙΠΤΗΡΑΣ", "ΝΙΠΤΗΡΑΣ ΑΠΟ ΧΑΛΑΖΙΑ"]);
  });
});

describe("a series of room photographs", () => {
  it("keeps the model card's square for room photographs, with no trim test", () => {
    const { container } = render(ROOMS);
    const grid = container.querySelector("#products .fb-fit-grid") as HTMLElement;
    expect(grid).not.toHaveClass("fb-fit-grid--wide");
    expect(container.querySelector(".fb-fit-trim")).toBeNull();
  });

  it("says by no cell a type line every model shares, which tells none of them apart", () => {
    const { container } = render(ROOMS);
    const cells = [...container.querySelectorAll("#products .fb-fit-cell")];
    expect(cells).toHaveLength(3);
    expect(cells.map((cell) => cell.querySelector(".ad-card__type")?.textContent ?? "")).toEqual(["", "", ""]);
    expect(container.querySelector("#products")).not.toHaveTextContent("ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ");
  });

  it("puts its opening photograph, too narrow for the window, in the head beside the name, and its other photograph in no row of one", () => {
    const { container } = render(ROOMS);
    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    const head = container.querySelector(".fb-fit-head") as HTMLElement;
    expect(head.querySelector(".fb-fit-head__figure img")).toHaveAttribute("alt", ROOMS.media.hero?.alt);
    expect(container.querySelector("#photos")).toBeNull();
  });
});

describe("a series printed without pieces", () => {
  const SHEET = { label: "Φύλλο δοκιμής", type: "PDF" as const, size: "—", lang: "—", source: "Brand Test", status: "request" as const, url: "" };
  const TABLES: CollectionView = collection({
    name: "Σύστημα δοκιμής",
    category: "furniture",
    media: { hero: photo("hero", { width: 1600, height: 1067 }), card: render16x9("card") },
    configurations: CONFIGURATIONS,
    downloads: [SHEET],
  });

  it("shows its configurations and its files after the head, and says that it shows codes", () => {
    const { container } = render(TABLES);
    const ids = [...container.querySelectorAll("main section[id]")].map((section) => section.id);
    expect(ids.filter((id) => ["products", "configurations", "documents"].includes(id))).toEqual(["configurations", "documents"]);
    expect(container.querySelector(".fb-fit-head__note")).not.toHaveTextContent("κωδικοί");
  });

  it("shows a mirror series' codes on the fittings layout", () => {
    const { container } = render(collection({ name: "Καθρέπτες δοκιμής", category: "mirrors", media: { hero: render16x9("hero"), card: render16x9("hero") }, codes: CODES, downloads: [SHEET] }));
    expect(container.querySelector("main.fb-collection--fittings")).not.toBeNull();
    expect(container.querySelector("#codes")).not.toBeNull();
    expect(container.querySelector(".fb-fit-head__note")).toHaveTextContent("Φινιρίσματα και μεγέθη");
  });
});
