// @vitest-environment jsdom
// Home's category tiles name brands (round 17, wave 8, BR-04; the owner's answer of 2026-11-22: only brands with published
// collections, which in the review stage means the collections the stage shows; wave 9, his «Name those brands too»: and
// the brands that have only products of no collection there, which the category's page lists after its collections): a
// tile names exactly the brands of the collections its category's page lists and of its products that belong to no
// collection, in the order of the brand list (the owner's seventeen, then the others), and a category that lists neither
// names no brand, on Home and on its own page. Read from the records alone, never the demo's samples, so a brand appears
// on a tile with its first collection or its first product of no collection, and never before.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { linkedBrands } from "@/components/prototype/brands";
import { categoryCollections, recordProducts } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { EmptyCategoryView } from "@/components/prototype/CategoryViews";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** The brands of a category's collections, and those of its product records that belong to no collection. */
async function listedBrands(category: string): Promise<{ readonly collections: ReadonlySet<string>; readonly loose: ReadonlySet<string> }> {
  const [collections, products] = await Promise.all([categoryCollections(category, "el"), recordProducts(category, "el")]);
  return {
    collections: new Set(collections.map(({ view }) => view.brand.slug)),
    loose: new Set(products.filter((product) => product.collection === null).map((product) => product.brand.slug)),
  };
}

/** The line a category's tile should read: the brands its page lists, in the brand list's order. */
async function expectedLine(category: string): Promise<string> {
  const { collections, loose } = await listedBrands(category);
  return (await linkedBrands())
    .filter((brand) => collections.has(brand.id) || loose.has(brand.id))
    .map((brand) => brand.name)
    .join(" · ");
}

describe("the brands on Home's category tiles (BR-04; wave 9, «Name those brands too»)", () => {
  it("name exactly the brands of the collections and the products of no collection each category lists, in the brand list's order, in both languages", async () => {
    for (const locale of ["el", "en"] as const) {
      for (const entry of await categoryEntries(locale)) expect(entry.line, `${entry.id} ${locale}`).toBe(await expectedLine(entry.id));
    }
  }, 30_000);

  it("name a brand that has only products of no collection in a category", async () => {
    const brands = await linkedBrands();
    const named = [];
    for (const entry of await categoryEntries("el")) {
      const { collections, loose } = await listedBrands(entry.id);
      for (const slug of [...loose].filter((brand) => !collections.has(brand))) {
        const name = brands.find((brand) => brand.id === slug)?.name;
        expect(name, `${entry.id}: ${slug} is a brand of the list`).toBeDefined();
        expect(entry.line.split(" · "), entry.id).toContain(name);
        named.push(`${entry.id} ${slug}`);
      }
    }
    expect(named.length, "a category the records give such a brand").toBeGreaterThan(0);
  }, 30_000);

  it("name no brand on a category that lists no collection and no product of no collection, on Home and on its own page", async () => {
    const entries = await categoryEntries("el");
    const bare = [];
    for (const entry of entries) {
      const { collections, loose } = await listedBrands(entry.id);
      if (collections.size === 0 && loose.size === 0) bare.push(entry);
    }
    expect(bare.length).toBeGreaterThan(0);
    for (const entry of bare) {
      expect(entry.line, entry.id).toBe("");
      cleanup();
      const element = (await EmptyCategoryView({ id: entry.id, locale: "el" })) as ReactElement<Record<string, unknown>>;
      const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
      const { container } = renderClient(await frame(element.props), { locale: "el" });
      expect(container.querySelector(".ad-brand-label"), entry.id).toBeNull();
    }
  }, 30_000);
});
