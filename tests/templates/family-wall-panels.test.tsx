// Wall panels (4Design's seven lines) take the tile layout through FAMILIES (components/templates/collection/model.ts):
// the line's opening photograph and facts, no band while the finishes are withheld, its patterns as cards of the
// maker's drawings, the first eight then «Εμφάνιση όλων». A pattern's page draws its one drawing in a frame of its own
// orientation (product-stage-drawing.test.tsx). Tiles, taps, sanitary ware, accessories, radiators, wellness and
// kitchens keep their 4:5 slabs, their one-product grid and their editorial stage. Every value is a test value, not a
// fact of any product.
// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { familyOf } from "@/components/templates/collection/model";
import type { CollectionView, DownloadView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection } from "./collection-fixtures";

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

const file = (label: string): DownloadView => ({ label, type: "PDF", size: "—", lang: "—", source: "Δοκιμή", status: "request", url: "" });
const render = (view: CollectionView, locale: "el" | "en" = "el") => renderClient(<CollectionPage collection={view} />, { locale });

describe("the registry, by the record's category", () => {
  it("gives wall panels the tile layout with finishes, a pattern's drawing in a frame of its own orientation", () => {
    expect(familyOf("wall-panels")).toMatchObject({ layout: "tile", options: "finishes", prefers: "samples", stage: "own" });
  });

  it("gives tiles, the fittings families, radiators, wellness, kitchens and no category 4:5 slabs, a one-product grid and the editorial stage", () => {
    for (const category of ["tiles", "taps", "sanitary", "accessories", "radiators", "wellness", "kitchens", null]) {
      expect(familyOf(category), String(category)).toMatchObject({ slab: "slab", single: "card", stage: "editorial" });
    }
  });
});

describe("a wall panel line", () => {
  const patterns = Array.from({ length: 10 }, (_, i) => card(`p${i}`, { name: `PATTERN ${i}`, type: "Techno Veneers", imageMode: "isolated" }));
  const view = collection({
    name: "Γραμμή δοκιμής",
    category: "wall-panels",
    keyFacts: [{ label: "Υποστρώματα", value: "STANDARD MDF · PLYWOOD" }],
    products: { items: patterns, total: patterns.length },
    downloads: [file("Τεχνικό φύλλο")],
    enquiry: { types: ["samples", "info", "project"], href: "#enquiry" },
  });

  it("has no band without finishes, and shows its first eight patterns, then «Εμφάνιση όλων»", () => {
    const { container } = render(view);
    expect(container.querySelector("#range")).toBeNull();
    const products = container.querySelector("#products") as HTMLElement;
    expect(products.querySelectorAll(".fb-collection-grid")[0]?.children).toHaveLength(8);
    expect(within(products).getByText(/Εμφάνιση όλων \(10\)/u)).toBeInTheDocument();
  });
});
