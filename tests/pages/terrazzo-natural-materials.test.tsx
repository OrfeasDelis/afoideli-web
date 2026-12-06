// @vitest-environment jsdom
// Terrazzo under Natural materials, by the owner's decision, and «Όψη terrazzo» a tile look for tiles that imitate it.
// The taxonomy, the menu, the category pages, the filters, Home's entries, the search and the sitemap say one thing:
// real terrazzo is «Φυσικό terrazzo» / "Natural terrazzo", a sub-category of Natural materials with a page of its own
// (Euval Matheria: «EUVAL® is a terrazzo produced with marble grits and white cement»); «Όψη terrazzo» / "Terrazzo
// look" is a tile look, for tile collections that imitate terrazzo: it holds the tile records filed under it, and, as an
// empty sub-category, shows nowhere while it holds none. Which records those are is read from the records, not named
// (WOW Design's Drops, «Inspired in the Terrazzo original from Venice», was the first, on 6 December 2026). The tile
// look keeps its own address, so nothing redirects, and Natural materials' sub-categories have pages of their own.
// Read from the catalogue as it stands, in both languages.
import "@testing-library/jest-dom/vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import NaturalMaterialsSubPage, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/categories/natural-materials/[sub]/page";
import TileSubPage from "@/app/[locale]/(site)/categories/tiles/[sub]/page";
import { findEntries, prepareSearchIndex } from "@/components/ui/Search/search-index";
import { queryTokens } from "@/components/ui/Search/search-text";
import { categoryCollections } from "@/components/pages/catalogue-records";
import { categoryEntries } from "@/components/pages/categories";
import { CategoryView, tileItems } from "@/components/pages/CategoryViews";
import { collectionTrail } from "@/components/pages/trails";
import { siteTranslator } from "@/components/pages/messages";
import { productsPanelColumns, subCategoryLabel } from "@/components/pages/nav";
import { siteSearchDocument, siteSearchIndex } from "@/components/pages/site-search";
import { findAll, prepareSearch } from "@/lib/search/match";
import { servedPagePaths } from "@/components/pages/site-pages";
import { spaceById } from "@/components/pages/spaces";
import { subShown } from "@/components/pages/catalogue-records";
import { listCollections } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOCALES = ["el", "en"] as const;
const prefix = (locale: "el" | "en"): string => (locale === "el" ? "" : "/en");
const params = (locale: string, sub: string) => ({ params: Promise.resolve({ locale, sub }) });

/** A category page: its frame is an async server component, rendered here by calling it. */
async function renderPage(page: Promise<ReactElement>, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

/** A route that renders a category view: its element, then the view's frame. */
async function renderRoute(page: Promise<unknown>, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const view = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderPage(view(element.props), locale);
}

const hrefs = (container: HTMLElement, selector = "a"): readonly string[] => [...container.querySelectorAll(selector)].map((link) => link.getAttribute("href") ?? "");

/** The tile collection records filed under a look, read from content/ as the records say it: slug and name. */
function tilesFiledUnder(look: string): readonly { readonly slug: string; readonly name: string }[] {
  const dir = join(process.cwd(), "content", "collections");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as { slug?: string; name?: string; category?: string; sub?: string | null })
    .filter((record) => record.category === "tiles" && record.sub === look && typeof record.slug === "string" && typeof record.name === "string")
    .map((record) => ({ slug: record.slug as string, name: record.name as string }));
}

/** The pages of the tile collections the records file under the terrazzo look, in a language. */
const terrazzoTiles = (locale: "el" | "en"): readonly string[] => tilesFiledUnder("terrazzo").map(({ slug }) => `${prefix(locale)}/collections/${slug}`);

/**
 * The pages of the tile collections filed under another look, or none, whose own summary prints «terrazzo» in a language
 * (Florim's Match-Up, filed under concrete: «a cement effect and a terrazzo effect», «όψη τσιμέντου και όψη terrazzo»).
 * The search reads a collection's summary, so it finds them by the word as well; which they are is read from the records.
 */
function tilesPrintingTerrazzo(locale: "el" | "en"): readonly string[] {
  const dir = join(process.cwd(), "content", "collections");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as { slug?: string; category?: string; sub?: string | null; summary?: Partial<Record<"el" | "en", string>> })
    .filter((record) => record.category === "tiles" && record.sub !== "terrazzo" && typeof record.slug === "string" && (record.summary?.[locale] ?? "").toLowerCase().includes("terrazzo"))
    .map((record) => `${prefix(locale)}/collections/${record.slug as string}`);
}

describe("which collections are which, read from the records", () => {
  it("files Euval Matheria, real terrazzo of marble grits and white cement, under Natural materials' terrazzo", async () => {
    for (const locale of LOCALES) {
      const terrazzo = (await categoryCollections("natural-materials", locale, "natural-terrazzo")).map(({ view }) => view.slug);
      expect(terrazzo).toEqual(["euval-matheria"]);
    }
  });

  it("files under the look «Όψη terrazzo» the tile collections whose records say they imitate terrazzo, and never Matheria", async () => {
    const filed = (await categoryCollections("tiles", "el", "terrazzo")).map(({ view }) => view.slug);
    expect([...filed].sort()).toEqual(tilesFiledUnder("terrazzo").map(({ slug }) => slug).sort());
    expect(filed).not.toContain("euval-matheria");
    const tiles = (await listCollections("el", { category: "tiles" })).items.map((card) => card.slug);
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles).not.toContain("euval-matheria");
  });
});

describe("the menu", () => {
  it("names terrazzo under Natural materials, and the tile look only while it holds something", async () => {
    for (const locale of LOCALES) {
      const shown = await subShown(locale);
      const groups = productsPanelColumns(locale, shown).flat();
      const naturals = groups.find((group) => group.id === "natural-materials");
      expect(naturals?.links).toEqual([{ href: `${prefix(locale)}/categories/natural-materials/natural-terrazzo`, label: locale === "el" ? "Φυσικό terrazzo" : "Natural terrazzo" }]);
      const terrazzoLinks = groups.flatMap((group) => [group.title, ...group.links]).filter((link) => /terrazzo/iu.test(`${link.href} ${link.label}`));
      // The tile look is named as the taxonomy names it, while a tile record is filed under it (read from the records).
      const look = tilesFiledUnder("terrazzo").length > 0 ? [{ href: `${prefix(locale)}/categories/tiles/terrazzo`, label: locale === "el" ? "Όψη terrazzo" : "Terrazzo look" }] : [];
      const expected = [...look, { href: `${prefix(locale)}/categories/natural-materials/natural-terrazzo`, label: locale === "el" ? "Φυσικό terrazzo" : "Natural terrazzo" }];
      expect(terrazzoLinks.map(({ href, label }) => ({ href, label })).sort((a, b) => a.href.localeCompare(b.href))).toEqual(expected.sort((a, b) => a.href.localeCompare(b.href)));
    }
  });
});

describe("the category pages", () => {
  it("give Natural materials tabs of its sub-categories that hold something, its collections as cards", async () => {
    for (const locale of LOCALES) {
      const page = await renderPage(CategoryView({ id: "natural-materials", locale }), locale);
      expect(page.querySelector("h1")).toHaveTextContent(locale === "el" ? "Φυσικά υλικά" : "Natural materials");
      expect(hrefs(page, "nav.ad-tabs a")).toEqual([`${prefix(locale)}/categories/natural-materials`, `${prefix(locale)}/categories/natural-materials/natural-terrazzo`]);
      expect(page.querySelector('nav.ad-tabs [aria-current="page"]')).toHaveTextContent(locale === "el" ? "Όλα" : "All");
      expect(hrefs(page, "article a")).toContain(`${prefix(locale)}/collections/euval-matheria`);
      cleanup();
    }
  });

  it("serve «Φυσικό terrazzo» at its own page, under Natural materials, with Matheria", async () => {
    expect(generateStaticParams()).toEqual([{ sub: "natural-terrazzo" }, { sub: "surfaces" }]);
    for (const locale of LOCALES) {
      const page = await renderRoute(NaturalMaterialsSubPage(params(locale, "natural-terrazzo")), locale);
      expect(page.querySelector("h1")).toHaveTextContent(locale === "el" ? "Φυσικά υλικά" : "Natural materials");
      expect(page.querySelector('.crumb [aria-current="page"], [aria-current="page"]')).not.toBeNull();
      expect(hrefs(page, ".crumb a, nav[aria-label] ol a")).toContain(`${prefix(locale)}/categories/natural-materials`);
      expect(page.querySelector('nav.ad-tabs [aria-current="page"]')).toHaveTextContent(locale === "el" ? "Φυσικό terrazzo" : "Natural terrazzo");
      expect(hrefs(page, "article a")).toContain(`${prefix(locale)}/collections/euval-matheria`);
      expect((await generateMetadata(params(locale, "natural-terrazzo"))).title).toBe(locale === "el" ? "Φυσικό terrazzo · Φυσικά υλικά" : "Natural terrazzo · Natural materials");
      cleanup();
    }
  });

  it("answer Not found for a natural material that holds nothing (Επιφάνειες, which no record is filed under), and serve the tile look only while it holds something", async () => {
    await expect(NaturalMaterialsSubPage(params("el", "surfaces"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    await expect(NaturalMaterialsSubPage(params("en", "terrazzo"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(await generateMetadata(params("el", "surfaces"))).toEqual({});
    // The tile look's page lists the tile collections the records file under it, never Matheria; empty, it is Not found.
    if (tilesFiledUnder("terrazzo").length === 0) {
      await expect(TileSubPage(params("el", "terrazzo"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
      return;
    }
    for (const locale of LOCALES) {
      const page = await renderRoute(TileSubPage(params(locale, "terrazzo")), locale);
      const listed = hrefs(page, "article a");
      expect(listed).toEqual(expect.arrayContaining([...terrazzoTiles(locale)]));
      expect(listed).not.toContain(`${prefix(locale)}/collections/euval-matheria`);
      cleanup();
    }
  });

  it("lead Matheria's page back through Natural materials and its terrazzo", () => {
    for (const locale of LOCALES) {
      const { trail, place } = collectionTrail("natural-materials", "natural-terrazzo", locale, siteTranslator(locale, "site.common"));
      expect(trail.map((step) => step.href)).toEqual([locale === "el" ? "/" : "/en", `${prefix(locale)}/categories/natural-materials`, `${prefix(locale)}/categories/natural-materials/natural-terrazzo`]);
      expect(place).toBe(subCategoryLabel("natural-materials", "natural-terrazzo", locale));
    }
  });
});

describe("the filters", () => {
  it("offer the tile look «Όψη terrazzo» only for tile collections filed under it, and never Natural materials' terrazzo", async () => {
    for (const locale of LOCALES) {
      const items = await tileItems(locale);
      const looks = items.flatMap((item) => (item.values as Readonly<Record<string, readonly string[]>>).look ?? []);
      expect(looks).not.toContain("natural-terrazzo");
      expect(looks.includes("terrazzo")).toBe((await categoryCollections("tiles", locale, "terrazzo")).length > 0);
      expect(items.map((item) => item.id)).not.toContain("euval-matheria");
    }
  });
});

describe("Home's entries and the spaces", () => {
  it("list Natural materials and no Terrazzo entry; the floors and walls hold Natural materials", async () => {
    for (const locale of LOCALES) {
      const ids = (await categoryEntries(locale)).map((entry) => entry.id);
      expect(ids).toContain("natural-materials");
      expect(ids).not.toContain("terrazzo");
    }
    expect(spaceById("floors-walls")?.categoryIds).toContain("natural-materials");
    expect(spaceById("floors-walls")?.categoryIds).not.toContain("terrazzo");
  });
});

describe("the search", () => {
  const found = async (locale: "el" | "en", query: string): Promise<readonly string[]> =>
    findEntries(prepareSearchIndex(await siteSearchIndex(locale)), queryTokens(query))
      .filter((entry) => entry.kind === "collection")
      .map((entry) => entry.href);

  it("finds Matheria, under Natural materials, by terrazzo and by the menu's words for it", async () => {
    // «terrazzo» also finds the tile collections the records file under the tile look, and those whose own summary
    // prints the word, as the records say, and no other collection.
    const sorted = (list: readonly string[]): readonly string[] => [...list].sort();
    expect(sorted(await found("el", "terrazzo"))).toEqual(sorted(["/collections/euval-matheria", ...terrazzoTiles("el"), ...tilesPrintingTerrazzo("el")]));
    expect(await found("el", "φυσικο terrazzo")).toEqual(["/collections/euval-matheria"]);
    expect(await found("el", "Φυσικά υλικά")).toEqual(["/collections/euval-matheria"]);
    expect(sorted(await found("en", "terrazzo"))).toEqual(sorted(["/en/collections/euval-matheria", ...terrazzoTiles("en"), ...tilesPrintingTerrazzo("en")]));
    expect(await found("en", "natural terrazzo")).toEqual(["/en/collections/euval-matheria"]);
  });

  it("finds by the tile look's words the tile collections filed under it or whose summary prints its word, and never Matheria", async () => {
    expect([...(await found("el", "όψη terrazzo"))].sort()).toEqual([...terrazzoTiles("el"), ...tilesPrintingTerrazzo("el")].sort());
    expect([...(await found("en", "terrazzo look"))].sort()).toEqual([...terrazzoTiles("en"), ...tilesPrintingTerrazzo("en")].sort());
    for (const locale of LOCALES) expect(await found(locale, locale === "el" ? "όψη terrazzo" : "terrazzo look")).not.toContain(`${prefix(locale)}/collections/euval-matheria`);
  });

  it("finds a tile collection by its look, as the menu files it", async () => {
    // The stone look's collections are read from the records. The component gallery's panel shows twelve matches at
    // most, in the index's order, and in English «stone» also matches «stoneware» (a limitation listed for the
    // developer), so there the look's words show some of them. The site's own fields and results page (lib/search)
    // list every match, and there each is found by the look's words with its name, even a collection named by the
    // look's own word (Florim's «Stone»), which the gallery's twelve cannot reach.
    const stone = tilesFiledUnder("stone");
    expect(stone.length).toBeGreaterThan(0);
    for (const locale of LOCALES) {
      const look = locale === "el" ? "όψη πέτρας" : "stone look";
      const pages = stone.map(({ slug }) => `${prefix(locale)}/collections/${slug}`);
      expect((await found(locale, look)).filter((href) => pages.includes(href)).length).toBeGreaterThan(0);
      const site = prepareSearch(await siteSearchDocument(locale));
      for (const { slug, name } of stone) expect(findAll(site, `${look} ${name}`).map((entry) => entry.href)).toContain(`${prefix(locale)}/collections/${slug}`);
    }
  });
});

describe("the sitemap and the addresses", () => {
  it("counts «Φυσικό terrazzo»'s page among the pages served, the tile look's only while it holds something, and no page of surfaces", async () => {
    const paths = await servedPagePaths();
    expect(paths).toContain("/categories/natural-materials");
    expect(paths).toContain("/categories/natural-materials/natural-terrazzo");
    expect(paths).not.toContain("/categories/natural-materials/surfaces");
    expect(paths.includes("/categories/tiles/terrazzo")).toBe(tilesFiledUnder("terrazzo").length > 0);
  });

  it("redirects nothing: the tile look keeps its address for tiles that imitate terrazzo", () => {
    const redirects = JSON.parse(readFileSync(join(process.cwd(), "content", "site", "redirects.json"), "utf8")) as { redirects?: readonly { from: string }[] } | readonly { from: string }[];
    const list = Array.isArray(redirects) ? redirects : ((redirects as { redirects?: readonly { from: string }[] }).redirects ?? []);
    expect(list.filter((entry) => entry.from.includes("terrazzo"))).toEqual([]);
  });
});
