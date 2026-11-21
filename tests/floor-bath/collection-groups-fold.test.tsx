// @vitest-environment jsdom
// Round 17, wave 4, the owner's answers on the family layouts. Groups of one or two products stand side by side in one row
// (q-small-groups): each keeps its band, its count and its index entry, and the page's order. A group of products shows
// its first eight, then «Εμφάνιση όλων (n)» (q-tall, as A-07 on the listings): a native disclosure that opens in place
// without scripts, the count still naming every product, each product's cell reachable by its slug. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import type { CollectionView, ProductCard } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, photo } from "./collection-fixtures";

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

const render = (view: CollectionView, locale: Lang = "el") => renderClient(<CollectionPage collection={view} />, { locale });
const products = (container: HTMLElement): HTMLElement => container.querySelector("#products") as HTMLElement;
const pieces = (word: string, count: number, extra: Partial<ProductCard> = {}): readonly ProductCard[] =>
  Array.from({ length: count }, (_, index) => card(`${word.toLowerCase()}-${index + 1}`, { name: `${word} ${index + 1}`, type: "Τύπος δοκιμής", image: photo(`${word}-${index + 1}`), ...extra }));

/** A sanitary record of four groups by piece: eleven washbasins, two WCs, one bidet, one shower tray. */
const PAGE: CollectionView = collection({
  name: "Σειρά δοκιμής",
  category: "sanitary",
  media: { hero: photo("hero", { width: 2000, height: 1357 }), card: photo("hero", { width: 2000, height: 1357 }) },
  products: { items: [...pieces("Washbasin", 11), ...pieces("WC", 2), ...pieces("Bidet", 1), ...pieces("Shower", 1)], total: 15 },
});

const groupIds = (container: HTMLElement): readonly string[] => [...products(container).querySelectorAll(".fb-fit-group")].map((group) => group.id);

describe("small groups side by side (q-small-groups)", () => {
  it("marks each group of one or two cells with its width, in the page's order, each with its own band, count and index entry", () => {
    const { container } = render(PAGE);
    const groups = [...products(container).querySelectorAll(".fb-fit-group")];
    expect(groups.map((group) => [group.id, [...group.classList].find((name) => name.startsWith("fb-fit-group--span")) ?? null])).toEqual([
      ["products-basin", null],
      ["products-wc", "fb-fit-group--span-2"],
      ["products-bidet", "fb-fit-group--span-1"],
      ["products-shower", "fb-fit-group--span-1"],
    ]);
    expect(groups.map((group) => group.querySelector(".fb-fit-group__count")?.textContent)).toEqual(["11 προϊόντα", "2 προϊόντα", "1 προϊόν", "1 προϊόν"]);
    expect([...products(container).querySelectorAll(".fb-fit-index a")].map((link) => link.getAttribute("href"))).toEqual(groupIds(container).map((id) => `#${id}`));
  });

  it("counts a group's cells, not its lines: one cell and two lines is a small group, whose lines stay under its cell", () => {
    const items = [...pieces("Washbasin", 5), ...pieces("WC", 1), ...pieces("WC", 2, { image: null }).map((item, index) => ({ ...item, id: `wc-line-${index}`, slug: `wc-line-${index}` }))];
    const { container } = render({ ...PAGE, products: { items, total: items.length } });
    const wc = products(container).querySelector("#products-wc") as HTMLElement;
    expect(wc).toHaveClass("fb-fit-group--span-1");
    expect(wc.querySelectorAll(".fb-fit-cell")).toHaveLength(1);
    expect(wc.querySelectorAll(".fb-fit-grid + .fb-lines .fb-line")).toHaveLength(2);
  });

  it("leaves a lone group, and a group of lines alone, at the full width", () => {
    const one = render({ ...PAGE, products: { items: pieces("WC", 2), total: 2 } });
    expect(products(one.container).querySelector(".fb-fit-group")?.className).toBe("fb-fit-group");
    cleanup();
    const lines = [...pieces("Washbasin", 4), ...pieces("WC", 2, { image: null })];
    const { container } = render({ ...PAGE, products: { items: lines, total: lines.length } });
    expect(products(container).querySelector("#products-wc")).toHaveClass("fb-fit-group--lines");
    expect(products(container).querySelector("#products-wc")?.className).not.toContain("span");
  });
});
