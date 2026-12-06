// @vitest-environment jsdom
// The catalogue from the records (components/pages/catalogue-records.ts): the tap and sanitary listings list the
// product records of their category, grouped by what each type line names, with filters only for the values the listed
// records hold; the tile listing's filters are the values the tile records hold; the search holds every brand,
// collection and product the content layer serves, in both languages. The demo's pages join in the review stage only
// (tests/pages/production-stage.test.tsx runs the production stage).
import "@testing-library/jest-dom/vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { findEntries, prepareSearchIndex } from "@/components/ui/Search/search-index";
import { ProductSheet } from "@/components/templates/product";
import { queryTokens } from "@/components/ui/Search/search-text";
import { categoryCollections, categoryProducts, cataloguePresence, holds } from "@/components/pages/catalogue-records";
import { tileItems, TilesView } from "@/components/pages/CategoryViews";
import { demoSearchEntries } from "@/components/pages/demo-catalogue";
import { panelColumnsOf } from "@/components/pages/nav";
import { ProductListing } from "@/components/pages/ProductListing";
import { loadProductPage } from "@/components/pages/product-pages";
import { mergeSearchIndex } from "@/components/pages/search-index";
import { getSearchIndex, listBrands, listCollections, listProducts } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOCALES = ["el", "en"] as const;

/** The tile sub-categories the collection records are filed under, read from content/, each once. */
function tileSubs(): readonly string[] {
  const dir = join(process.cwd(), "content", "collections");
  const subs = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as { category?: string; sub?: string | null })
    .filter((record) => record.category === "tiles" && typeof record.sub === "string")
    .map((record) => record.sub as string);
  return [...new Set(subs)];
}

/** The brands the tile collection records name, read from content/, each once, with the name its brand record gives it. */
function tileBrands(): ReadonlyMap<string, string> {
  const dir = join(process.cwd(), "content");
  const ids = readdirSync(join(dir, "collections"))
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(dir, "collections", file), "utf8")) as { category?: string; brand?: string })
    .filter((record) => record.category === "tiles" && typeof record.brand === "string")
    .map((record) => record.brand as string);
  return new Map([...new Set(ids)].map((id) => [id, (JSON.parse(readFileSync(join(dir, "brands", `${id}.json`), "utf8")) as { name: string }).name]));
}

interface TaxonomyCategory {
  readonly id: string;
  readonly subs?: readonly { readonly id: string; readonly label: { readonly el: string } }[];
}

function taxonomy(): readonly TaxonomyCategory[] {
  return JSON.parse(readFileSync(join(process.cwd(), "content", "taxonomy", "categories.json"), "utf8")) as readonly TaxonomyCategory[];
}

/** A category's sub-category ids, as the taxonomy lists them. */
function taxonomySubs(category: string): readonly string[] {
  return (taxonomy().find((entry) => entry.id === category)?.subs ?? []).map((sub) => sub.id);
}

/** A tile sub-category's Greek label, as the taxonomy writes it. */
function subLabel(sub: string): string {
  return taxonomy().find((entry) => entry.id === "tiles")?.subs?.find((entry) => entry.id === sub)?.label.el ?? sub;
}

async function listing(category: string, locale: "el" | "en", sub?: string): Promise<HTMLElement> {
  const element = await ProductListing({ category, locale, ...(sub === undefined ? {} : { sub }) });
  if (element === null) throw new Error(`${category} lists nothing`);
  return renderClient(element, { locale }).container;
}

/** The facets the listing offers, by name, with their options' labels: its filter popovers. */
function facetOptions(container: HTMLElement): Readonly<Record<string, readonly string[]>> {
  const popovers = [...container.querySelectorAll('.ad-popover[role="group"]')];
  return Object.fromEntries(popovers.map((popover) => [popover.getAttribute("aria-label") ?? "", [...popover.querySelectorAll(".ad-check__text")].map((label) => label.textContent ?? "")]));
}

describe("the tap listing", () => {
  it.each(LOCALES)("lists every tap product record, once, and every tap collection (%s)", async (locale) => {
    const container = await listing("taps", locale);
    const records = (await listProducts(locale, { category: "taps" })).items;
    expect(container.querySelector('section[aria-labelledby="taps-products"]')).toHaveTextContent(`${records.length} ${locale === "el" ? "προϊόντα" : "products"}`);
    const hrefs = [...container.querySelectorAll('section[aria-labelledby="taps-products"] article a')].map((link) => link.getAttribute("href"));
    for (const card of records) expect(hrefs).toContain(card.href);
    const collections = (await listCollections(locale, { category: "taps" })).items.map((card) => card.href);
    const row = [...container.querySelectorAll('section[aria-labelledby="taps-collections"] article a')].map((link) => link.getAttribute("href"));
    for (const href of collections) expect(row).toContain(href);
  });

  it("groups the products by their use, as the collection pages do, and offers the brands, uses, collections and finishes the records hold", async () => {
    const container = await listing("taps", "el");
    expect(container.querySelector("#taps-group-basin")).not.toBeNull();
    expect(container.querySelector("#taps-group-shower")).not.toBeNull();
    const facets = facetOptions(container);
    expect(Object.keys(facets)).toEqual(["Brand", "Λειτουργία", "Συλλογή", "Φινίρισμα"]);
    expect(facets.Brand).toEqual(expect.arrayContaining(["Zucchetti", "Fantini", "Treemme"]));
    expect(facets["Λειτουργία"]).toEqual(expect.arrayContaining(["Νιπτήρας", "Ντους"]));
    expect(facets["Συλλογή"]).toEqual(expect.arrayContaining(["Octo X", "Nostromo", "Aurelia"]));
    expect(facets["Φινίρισμα"]).toEqual(expect.arrayContaining(["PVD Brushed Gold", "Chrome"]));
  });

  it("groups and filters alike in Greek and in English: the same products in the same groups", async () => {
    const el = await categoryProducts("taps", "el");
    const en = await categoryProducts("taps", "en");
    expect(en.map((product) => product.id)).toEqual(el.map((product) => product.id));
    const elContainer = await listing("taps", "el");
    const groupsEl = [...elContainer.querySelectorAll(".site-group")].map((group) => [group.id, group.querySelectorAll("article").length]);
    cleanup();
    const enContainer = await listing("taps", "en");
    const groupsEn = [...enContainer.querySelectorAll(".site-group")].map((group) => [group.id, group.querySelectorAll("article").length]);
    expect(groupsEn).toEqual(groupsEl);
  });
});

describe("the sanitary listing", () => {
  it("lists every sanitary product record, grouped by kind, washbasins first", async () => {
    const container = await listing("sanitary", "el");
    const records = (await listProducts("el", { category: "sanitary" })).items;
    const cards = container.querySelectorAll('section[aria-labelledby="sanitary-products"] article');
    // The demo's Flow joins in the review stage.
    expect(cards).toHaveLength(records.length + 1);
    const groups = [...container.querySelectorAll(".site-group")].map((group) => group.id);
    expect(groups[0]).toBe("sanitary-group-washbasin");
    expect(groups).toEqual(expect.arrayContaining(["sanitary-group-wc", "sanitary-group-bidet"]));
  });

  it("lists on a sub-category's page only what its type line files under it", async () => {
    const container = await listing("sanitary", "el", "washbasins");
    expect(container.querySelectorAll('section[aria-labelledby="sanitary-products"] article').length).toBeGreaterThan(10);
    expect(container.querySelector("#sanitary-group-wc")).toBeNull();
    expect(container.querySelector("#sanitary-group-washbasin")).not.toBeNull();
  });

  it("leads an Itaca washbasin to the configurator with it chosen, and every other product to its page", async () => {
    const container = await listing("sanitary", "el");
    const hrefs = [...container.querySelectorAll('section[aria-labelledby="sanitary-products"] article a')].map((link) => link.getAttribute("href") ?? "");
    expect(hrefs).toContain("/collections/ceramica-cielo-itaca?t=pedestal#configurator");
    expect(hrefs).toContain("/products/ceramica-flaminia-app-ap118");
  });
});

describe("the tile listing's filters", () => {
  it("are the values the tile records hold: the brands, looks, uses, formats and thicknesses they state", async () => {
    const element = (await TilesView({ locale: "el" })) as ReactElement<Record<string, unknown>>;
    const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
    const { container } = renderClient(await frame(element.props));
    const facets = facetOptions(container);
    // The looks are read from the tile records, so that a new import that files a tile under another look needs no edit here.
    const filed = tileSubs();
    expect([...(facets["Όψη"] ?? [])].sort()).toEqual(filed.map((sub) => subLabel(sub)).sort());
    const items = await tileItems("el");
    // So are the brands, for a new import's brand: the facet offers each brand of the tile records once, under its
    // record's name, in the order the listing first lists one of its collections.
    const brands = [...new Set(items.flatMap((item) => item.values?.brand ?? []))];
    const named = tileBrands();
    expect([...brands].sort()).toEqual([...named.keys()].sort());
    expect(facets.Brand).toEqual(brands.map((id) => named.get(id)));
    expect([...named.keys()]).toEqual(expect.arrayContaining(["ceramica-sant-agostino", "florim", "kronos", "mutina", "provenza"]));
    const looks = new Set(items.flatMap((item) => item.values?.look ?? []));
    expect([...looks].sort()).toEqual([...filed].sort());
    expect(filed).toEqual(expect.arrayContaining(["bricklane", "marble", "stone", "terracotta"]));
  });

  it("hold the same option ids in both languages", async () => {
    expect((await tileItems("en")).map((item) => item.values)).toEqual((await tileItems("el")).map((item) => item.values));
  });
});

describe("what each category holds", () => {
  it("counts the records of every category of the taxonomy, and the sub-categories they are filed under", async () => {
    const presence = await cataloguePresence("el");
    expect(holds(presence.get("taps"))).toBe(true);
    expect(holds(presence.get("mirrors"))).toBe(true);
    expect(holds(presence.get("enclosures"))).toBe(false);
    expect(holds(presence.get("tiles"), "bricklane")).toBe(true);
    // Every tile sub-category of the taxonomy is held exactly when a tile record is filed under it.
    const filed = tileSubs();
    for (const sub of taxonomySubs("tiles")) expect(holds(presence.get("tiles"), sub)).toBe(filed.includes(sub));
    expect(taxonomySubs("tiles").some((sub) => !filed.includes(sub))).toBe(true);
    expect(holds(presence.get("sanitary"), "washbasins")).toBe(true);
    expect(holds(presence.get("sanitary"), "baths")).toBe(false);
    expect(presence.get("accessories")?.collections).toBe((await categoryCollections("accessories", "el")).length);
  });
});

describe("the menu panel's columns", () => {
  it("place a category the taxonomy adds in the last column, with no code", () => {
    const columns = panelColumnsOf([{ id: "tiles", label: "Πλακάκια", href: "/categories/tiles" }, { id: "garden", label: "Κήπος", href: "/categories/garden" }], "el");
    expect(columns[0]?.map((group) => group.id)).toEqual(["tiles"]);
    expect(columns.at(-1)?.map((group) => group.id)).toEqual(["garden"]);
  });
});

describe("a product page's trail", () => {
  it.each(LOCALES)("leads through the category its record names, then its collection (%s)", async (locale) => {
    vi.stubGlobal("IntersectionObserver", class { observe(): void {} unobserve(): void {} disconnect(): void {} });
    const page = await loadProductPage("treemme-aurelia-it-2c11-cc-au-zz", locale);
    if (page === null) throw new Error("no Aurelia product");
    const { container } = renderClient(<ProductSheet product={page.view} />, { locale });
    const crumbs = [...container.querySelectorAll(".crumb a")].map((link) => [link.textContent, link.getAttribute("href")]);
    const prefix = locale === "el" ? "" : "/en";
    expect(crumbs).toEqual([
      [locale === "el" ? "Αρχική" : "Home", locale === "el" ? "/" : "/en"],
      [locale === "el" ? "Μπαταρίες" : "Taps", `${prefix}/categories/taps`],
      ["Aurelia", `${prefix}/collections/treemme-aurelia`],
    ]);
    vi.unstubAllGlobals();
  });
});

describe("the search", () => {
  it.each(LOCALES)("holds every brand, collection and product the content layer serves, each page once (%s)", async (locale) => {
    const index = mergeSearchIndex(demoSearchEntries(locale), await getSearchIndex(locale));
    const hrefs = new Set(index.map((entry) => entry.href));
    expect(hrefs.size).toBe(index.length);
    const records = [
      ...(await listBrands(locale)).items.filter((card) => !card.name.includes("[PLACEHOLDER]")).map((card) => card.href),
      ...(await listCollections(locale)).items.filter((card) => !card.name.includes("[PLACEHOLDER]")).map((card) => card.href),
      ...(await listProducts(locale)).items.filter((card) => !card.name.includes("[PLACEHOLDER]")).map((card) => card.href),
    ];
    for (const href of records) expect(hrefs.has(href), href).toBe(true);
  });

  it("finds a product by its code and an English word on the English pages", async () => {
    const el = prepareSearchIndex(mergeSearchIndex(demoSearchEntries("el"), await getSearchIndex("el")));
    expect(findEntries(el, queryTokens("ZOX5515")).map((entry) => entry.href)).toContain("/products/zucchetti-zox5515");
    expect(findEntries(el, queryTokens("νιπτηρα")).length).toBeGreaterThan(0);
    const en = prepareSearchIndex(mergeSearchIndex(demoSearchEntries("en"), await getSearchIndex("en")));
    const mixers = findEntries(en, queryTokens("washbasin mixer"));
    expect(mixers.length).toBeGreaterThan(0);
    expect(mixers.every((entry) => entry.href.startsWith("/en/"))).toBe(true);
    expect(findEntries(en, queryTokens("sauna")).map((entry) => entry.href)).toContain("/en/brands/effe");
  });
});
