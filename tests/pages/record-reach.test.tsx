// @vitest-environment jsdom
// A collection record reaches its category page, its brand page, the Collections index and the search with no code. A
// category with no view of its own lists its collection records (or says it has none); the sanitary and tap pages list
// every record of theirs; every brand with a record has a page, which lists its collections; the header's search holds
// the content layer's records beside the demo's entries, each page once, and no placeholder seed. In both languages:
// each card and page at its English address there.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { brandPageSlugs } from "@/components/pages/brand-pages";
import { BRANDS, brandPageHref, linkedBrands } from "@/components/pages/brands";
import { BrandRecordView } from "@/components/pages/BrandRecordView";
import { categoryCollections } from "@/components/pages/catalogue-records";
import { RecordsCategoryView } from "@/components/pages/CategoryViews";
import { navCategoryIds } from "@/components/pages/nav";
import { mergeSearchIndex } from "@/components/pages/search-index";
import { listCollections, listProducts } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { collectionsCount as collections, recordPages } from "./record-listing";

afterEach(cleanup);

// The counts and lists below come from the records, so that adding a collection needs no edit here; the collections
// named are the rule's own cases, which no addition changes.

/** A category of the list that holds no record at all, while there is one. */
const EMPTY = (
  await Promise.all(
    navCategoryIds().map(async (id) => ({ id, held: (await listCollections("el", { category: id })).items.length + (await listProducts("el", { category: id })).items.length })),
  )
).find(({ held }) => held === 0)?.id;

const hrefsIn = (container: HTMLElement): readonly (string | null)[] => [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

/** A category page: its frame is an async server component, rendered here by calling it, as category-photos.test.ts does. */
async function renderPage(page: Promise<ReactElement>, locale: "el" | "en" = "el"): Promise<ReturnType<typeof renderClient>> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale });
}

describe("a category with no view of its own", () => {
  it("lists its collection records as cards leading to their pages, with their count (the demo's two in review)", async () => {
    const { container } = await renderPage(RecordsCategoryView({ id: "tiles", locale: "el" }));
    const cards = [...container.querySelectorAll("article")];
    const pages = await recordPages({ category: "tiles" }, "el");

    expect(cards).toHaveLength(pages.length);
    expect(container).toHaveTextContent(collections(pages.length, "el"));
    expect(hrefsIn(container)).toEqual(expect.arrayContaining([...pages]));
    expect(hrefsIn(container)).toEqual(
      expect.arrayContaining(["/collections/kronos-kore", "/collections/kronos-giant", "/collections/kronos-crush", "/collections/florim-glam-luxe", "/collections/mutina-din"]),
    );
  });

  it.runIf(EMPTY !== undefined)("says so plainly when it has none, as before", async () => {
    const { container } = await renderPage(RecordsCategoryView({ id: EMPTY ?? "", locale: "el" }));

    expect(container.querySelectorAll(".ad-grid--collections article")).toHaveLength(0);
    expect(container).toHaveTextContent("Τα προϊόντα αυτής της κατηγορίας δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.");
  });
});

/** The hrefs of a category's listed collections' cards. */
async function cardHrefs(category: string, locale: "el" | "en", sub?: string): Promise<readonly string[]> {
  return (await categoryCollections(category, locale, sub)).map(({ card }) => (card(false).props as { readonly href: string }).href);
}

describe("categoryCollections", () => {
  it("lists a category's collections, the demo's first in review, then every record, each at its page", async () => {
    expect(await cardHrefs("tiles", "el")).toEqual(await recordPages({ category: "tiles" }, "el"));
    expect(await cardHrefs("taps", "el")).toEqual(await recordPages({ category: "taps" }, "el"));
    expect(await cardHrefs("tiles", "el", "bricklane")).toEqual(await recordPages({ category: "tiles", sub: "bricklane" }, "el"));
    const taps = await cardHrefs("taps", "el");
    expect(taps.indexOf("/collections/fantini-nostromo")).toBeGreaterThan(-1);
    expect(taps.indexOf("/collections/fantini-nostromo")).toBeLessThan(taps.indexOf("/collections/zucchetti-octo-x"));
    expect(await cardHrefs("tiles", "el", "bricklane")).toContain("/collections/kronos-kore");
  });
});

describe("the brand pages", () => {
  it("are those of the demo dataset and of every brand record, each once", async () => {
    const slugs = await brandPageSlugs();

    expect(slugs).toEqual(expect.arrayContaining(["kronos", "florim", "zucchetti", "ceramica-cielo", "fantini", "scavolini"]));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("list a brand record's collections, each leading to its page", async () => {
    const page = await BrandRecordView({ id: "kronos", locale: "el" });
    if (page === null) throw new Error("no brand page for kronos");
    const { container } = renderClient(page);

    expect(container.querySelector('section[aria-labelledby="brand-collections"]')).toHaveTextContent(collections((await listCollections("el", { brand: "kronos" })).items.length, "el"));
    expect(hrefsIn(container)).toEqual(expect.arrayContaining(["/collections/kronos-kore", "/collections/kronos-giant", "/collections/kronos-crush", "/collections/kronos-pierre-vive"]));
    expect(hrefsIn(container).filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});

describe("the brand list's links", () => {
  it("lead every brand of the client's list that has a record to its page, and keep the list's names and order", async () => {
    const records = new Set(await brandPageSlugs());
    const linked = await linkedBrands();

    // The owner's seventeen first, in his order; the brands with a record he did not list follow.
    expect(linked.slice(0, BRANDS.length).map((brand) => brand.name)).toEqual(BRANDS.map((brand) => brand.name));
    for (const brand of linked) expect(brand.hasPage).toBe(records.has(brand.id));
    const page = (id: string, locale: "el" | "en") => {
      const brand = linked.find((entry) => entry.id === id);
      return brand === undefined ? undefined : brandPageHref(brand, locale);
    };
    expect(page("fantini", "el")).toBe("/brands/fantini");
    expect(page("tubes", "el")).toBe("/brands/tubes");
    expect(page("tubes", "en")).toBe("/en/brands/tubes");
    // A brand of his list that has no record yet has no page, in either language, while there is one. It is found in
    // the records, not named: the one named here before got its record, and its page with it.
    const unrecorded = BRANDS.filter((brand) => !records.has(brand.id));
    for (const brand of unrecorded) {
      expect(page(brand.id, "el")).toBeUndefined();
      expect(page(brand.id, "en")).toBeUndefined();
    }
    for (const brand of BRANDS.filter((entry) => records.has(entry.id))) {
      expect(page(brand.id, "el")).toBe(`/brands/${brand.id}`);
      expect(page(brand.id, "en")).toBe(`/en/brands/${brand.id}`);
    }
  });
});

describe("in English", () => {
  it("lists a category's records at their English addresses, counted in English", async () => {
    const { container } = await renderPage(RecordsCategoryView({ id: "accessories", locale: "en" }), "en");
    const pages = await recordPages({ category: "accessories" }, "en");
    expect(container.querySelector("h1")).toHaveTextContent("Accessories");
    expect(container).toHaveTextContent(collections(pages.length, "en"));
    expect(hrefsIn(container)).toEqual(expect.arrayContaining([...pages]));
    expect(hrefsIn(container)).toEqual(expect.arrayContaining(["/en/collections/decor-walther-brownie", "/en/collections/decor-walther-stone", "/en/collections/decor-walther-crystal"]));
    expect(await cardHrefs("taps", "en")).toEqual(await recordPages({ category: "taps" }, "en"));
  });

  it("gives a brand record's page its collections at their English addresses", async () => {
    const page = await BrandRecordView({ id: "tubes", locale: "en" });
    if (page === null) throw new Error("no brand page for tubes");
    const { container } = renderClient(page, { locale: "en" });
    expect(container.querySelector('section[aria-labelledby="brand-collections"]')).toHaveTextContent(collections((await listCollections("en", { brand: "tubes" })).items.length, "en"));
    expect(hrefsIn(container)).toContain("/en/collections/tubes-terre");
    expect(hrefsIn(container).filter((href) => href?.startsWith("/") && href !== "/en" && !/^\/en[/#?]/u.test(href))).toEqual([]);
  });
});

describe("mergeSearchIndex", () => {
  const entry = (name: string, href: string) => ({ kind: "collection" as const, name, meta: "Brand", href, image: null, extra: "" });

  it("keeps the demo's entries first, adds each record once by its page, and leaves placeholder seeds out", () => {
    const demo = [entry("Kore", "/collections/kronos-kore")];
    const records = [entry("Kore", "/collections/kronos-kore"), entry("Yoku", "/collections/effe-yoku"), entry("[PLACEHOLDER] Brand A Collection 1", "/collections/brand-a-collection-1")];

    expect(mergeSearchIndex(demo, records)).toEqual([entry("Kore", "/collections/kronos-kore"), entry("Yoku", "/collections/effe-yoku")]);
  });
});
