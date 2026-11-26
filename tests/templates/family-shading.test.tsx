// «Σκίαστρα» (Mutina Emisferi) take the tile layout through FAMILIES (components/templates/collection/model.ts), their
// colours as slabs named colours. A collection that is one element folds it into the head: no grid of one card, no
// count of products, a link to the element's own page, and no sizes tab that would repeat the head's size. Every value
// is a test value, not a fact of any product.
// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { familyOf } from "@/components/templates/collection/model";
import { foldedProduct, foldedStatements, rangeTabs } from "@/components/templates/collection/tile/model";
import { siteTranslator } from "@/components/pages/messages";
import type { CollectionView, OptionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, photo } from "./collection-fixtures";

const t = siteTranslator("el", "site.collection");
const words = { t, common: siteTranslator("el", "site.common") };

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

const NB = "\u00a0";
const colour = (id: string, extra: Partial<OptionView> = {}): OptionView => ({ id, name: id.toUpperCase(), swatch: `/media/test/${id}.webp`, status: "documented", ...extra });
const render = (view: CollectionView, locale: "el" | "en" = "el") => renderClient(<CollectionPage collection={view} />, { locale });

describe("the registry, by the record's category", () => {
  it("gives «Σκίαστρα» the tile layout with colours, a collection of one element folded into its head", () => {
    expect(familyOf("shading")).toMatchObject({ layout: "tile", options: "colours", prefers: "samples", single: "fold", slab: "slab" });
  });
});

describe("a collection of one element", () => {
  const element = card("element", { name: "Στοιχείο", type: "Τρισδιάστατο στοιχείο δοκιμής" });
  const one: CollectionView = collection({
    category: "shading",
    keyFacts: [{ label: "Μέγεθος", value: `33·33·10${NB}cm` }],
    colours: [{ id: "a", name: "A", swatch: "/media/test/a.webp", status: "documented" }],
    formats: { _: [{ format: `33·33·10${NB}cm`, thickness: `10${NB}cm`, codes: {} }] },
    products: { items: [element], total: 1 },
  });

  it("folds its one product into the head in a family that asks for it", () => {
    expect(foldedProduct(one, familyOf("shading"))?.id).toBe("element");
    expect(foldedProduct(one, familyOf("tiles"))).toBeNull();
    expect(foldedProduct({ ...one, products: { items: [element, card("other")], total: 2 } }, familyOf("shading"))).toBeNull();
  });

  it("states no count of products in its head", () => {
    const statements = { notes: [], facts: [{ label: "Μέγεθος", value: "33", wide: false }, { label: "Προϊόντα", value: "1", wide: false }] };
    expect(foldedStatements(statements, t).facts.map((fact) => fact.label)).toEqual(["Μέγεθος"]);
  });

  it("leaves its one size to the head's size fact, and keeps the sizes tab when the head states none", () => {
    expect(rangeTabs(one, familyOf("shading"), words).map((tab) => tab.id)).toEqual(["colours"]);
    expect(rangeTabs({ ...one, keyFacts: [] }, familyOf("shading"), words).map((tab) => tab.id)).toEqual(["colours", "sizes"]);
    expect(rangeTabs({ ...one, category: "tiles" }, familyOf("tiles"), words).map((tab) => tab.id)).toEqual(["colours", "sizes"]);
  });
});

describe("a Σκίαστρο collection of one element", () => {
  const element = card("element", { name: "Στοιχείο δοκιμής", type: "Τρισδιάστατο στοιχείο δοκιμής", href: "/products/element", imageMode: "isolated" });
  const view = collection({
    name: "Σκίαστρο δοκιμής",
    category: "shading",
    keyFacts: [{ label: "Μέγεθος", value: `33·33·10${NB}cm` }],
    colours: ["beige", "brown"].map((id) => colour(id)),
    formats: { _: [{ format: `33·33·10${NB}cm`, thickness: `10${NB}cm`, codes: {} }] },
    media: { card: photo("card", { width: 1257, height: 1600 }), hero: photo("hero", { width: 1600, height: 1000 }) },
    products: { items: [element], total: 1 },
    enquiry: { types: ["samples", "info"], href: "#enquiry" },
  });

  it("draws no grid of one card, and leads from its head to the element's own page", () => {
    const { container } = render(view);
    expect(container.querySelector("#products")).toBeNull();
    const about = container.querySelector("#about") as HTMLElement;
    expect(within(about).getByRole("link", { name: /Στοιχείο δοκιμής/ })).toHaveAttribute("href", "/products/element");
    expect(about).not.toHaveTextContent("Προϊόντα");
  });

  it("names its options colours, and leaves its one size to the head", () => {
    const { container } = render(view);
    const range = container.querySelector("#range") as HTMLElement;
    expect(within(range).getByRole("heading", { level: 2 })).toHaveTextContent("Χρώματα");
    expect(within(range).queryByRole("tablist")).toBeNull();
    expect(range.querySelector(".ad-table--matrix")).toBeNull();
  });

  it("leaves «Προϊόντα» out of the page index", () => {
    const { container } = render(view);
    const index = container.querySelector("nav.section-nav") as HTMLElement;
    expect(index).not.toHaveTextContent("Προϊόντα");
  });

  it("does the same in English", () => {
    const { container } = render(view, "en");
    expect(within(container.querySelector("#about") as HTMLElement).getByRole("link", { name: /Στοιχείο δοκιμής/ })).toBeInTheDocument();
    expect(within(container.querySelector("#range") as HTMLElement).getByRole("heading", { level: 2 })).toHaveTextContent("Colours");
  });
});
