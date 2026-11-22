// @vitest-environment jsdom
// Terrazzo under Natural materials (round 17, wave 6; the owner's answer of 2026-11-22: «Move Terrazzo under Natural
// materials, and keep «Όψη terrazzo» for tiles that imitate it»). The taxonomy, the menu, the category pages, the
// filters, Home's entries, the search and the sitemap say one thing: real terrazzo is «Φυσικό terrazzo» / "Natural
// terrazzo", a sub-category of Natural materials with a page of its own (Euval Matheria: «EUVAL® is a terrazzo produced
// with marble grits and white cement»); «Όψη terrazzo» / "Terrazzo look" stays a tile look, for tile collections that
// imitate terrazzo, and none of the tile records says it imitates terrazzo, so the look holds nothing and shows nowhere
// (D-07) until one is filed under it. No address a page answered at changes: the tile look keeps its own, and Natural
// materials' sub-categories are new pages. Read from the catalogue as it stands, in both languages.
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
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
import { findEntries, prepareSearchIndex } from "@/components/ds/Search/search-index";
import { queryTokens } from "@/components/ds/Search/search-text";
import { categoryCollections } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { CategoryView, tileItems } from "@/components/prototype/CategoryViews";
import { collectionTrail } from "@/components/prototype/trails";
import { siteTranslator } from "@/components/prototype/messages";
import { productsPanelColumns, subCategoryLabel } from "@/components/prototype/nav";
import { siteSearchIndex } from "@/components/prototype/site-search";
import { servedPagePaths } from "@/components/prototype/site-pages";
import { spaceById } from "@/components/prototype/spaces";
import { subShown } from "@/components/prototype/catalogue-records";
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

describe("which collections are which, read from the records", () => {
  it("files Euval Matheria, real terrazzo of marble grits and white cement, under Natural materials' terrazzo", async () => {
    for (const locale of LOCALES) {
      const terrazzo = (await categoryCollections("natural-materials", locale, "natural-terrazzo")).map(({ view }) => view.slug);
      expect(terrazzo).toEqual(["euval-matheria"]);
    }
  });

  it("files no tile collection under the look «Όψη terrazzo»: none of the tile records says it imitates terrazzo", async () => {
    expect(await categoryCollections("tiles", "el", "terrazzo")).toEqual([]);
    const tiles = (await listCollections("el", { category: "tiles" })).items.map((card) => card.slug);
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles).not.toContain("euval-matheria");
  });
});

describe("the menu", () => {
  it("names terrazzo under Natural materials, and the tile look nowhere while it holds nothing", async () => {
    for (const locale of LOCALES) {
      const shown = await subShown(locale);
      const groups = productsPanelColumns(locale, shown).flat();
      const naturals = groups.find((group) => group.id === "natural-materials");
      expect(naturals?.links).toEqual([{ href: `${prefix(locale)}/categories/natural-materials/natural-terrazzo`, label: locale === "el" ? "Φυσικό terrazzo" : "Natural terrazzo" }]);
      const terrazzoLinks = groups.flatMap((group) => [group.title, ...group.links]).filter((link) => /terrazzo/iu.test(`${link.href} ${link.label}`));
      expect(terrazzoLinks.map((link) => link.href)).toEqual([`${prefix(locale)}/categories/natural-materials/natural-terrazzo`]);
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

  it("answer Not found for a natural material that holds nothing (Επιφάνειες, until Beat is built) and for the empty tile look", async () => {
    await expect(NaturalMaterialsSubPage(params("el", "surfaces"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    await expect(NaturalMaterialsSubPage(params("en", "terrazzo"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    await expect(TileSubPage(params("el", "terrazzo"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(await generateMetadata(params("el", "surfaces"))).toEqual({});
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
    expect(await found("el", "terrazzo")).toEqual(["/collections/euval-matheria"]);
    expect(await found("el", "φυσικο terrazzo")).toEqual(["/collections/euval-matheria"]);
    expect(await found("el", "Φυσικά υλικά")).toEqual(["/collections/euval-matheria"]);
    expect(await found("en", "terrazzo")).toEqual(["/en/collections/euval-matheria"]);
    expect(await found("en", "natural terrazzo")).toEqual(["/en/collections/euval-matheria"]);
  });

  it("finds no collection by the tile look's words while no tile collection is filed under it", async () => {
    expect(await found("el", "όψη terrazzo")).toEqual([]);
    expect(await found("en", "terrazzo look")).toEqual([]);
  });

  it("finds a tile collection by its look, as the menu files it", async () => {
    expect(await found("el", "όψη πέτρας")).toContain("/collections/kronos-pierre-vive");
    expect(await found("en", "stone look")).toContain("/en/collections/kronos-pierre-vive");
  });
});

describe("the sitemap and the addresses", () => {
  it("counts «Φυσικό terrazzo»'s page among the pages served, and no page of the empty tile look or surfaces", async () => {
    const paths = await servedPagePaths();
    expect(paths).toContain("/categories/natural-materials");
    expect(paths).toContain("/categories/natural-materials/natural-terrazzo");
    expect(paths).not.toContain("/categories/natural-materials/surfaces");
    expect(paths).not.toContain("/categories/tiles/terrazzo");
  });

  it("redirects nothing: the tile look keeps its address for the tiles that will imitate terrazzo", () => {
    const redirects = JSON.parse(readFileSync(join(process.cwd(), "content", "site", "redirects.json"), "utf8")) as { redirects?: readonly { from: string }[] } | readonly { from: string }[];
    const list = Array.isArray(redirects) ? redirects : ((redirects as { redirects?: readonly { from: string }[] }).redirects ?? []);
    expect(list.filter((entry) => entry.from.includes("terrazzo"))).toEqual([]);
  });
});
