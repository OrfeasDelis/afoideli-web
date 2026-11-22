// @vitest-environment jsdom
// The three sample pages (round 17, wave 6; the owner's answer of 2026-11-22: «Take them off at launch»): the design
// system's demo models Dave Cabinet Highline and Dave Cabinet Backwall (bathroom furniture) and Flow (sanitary ware) have
// pages, cards, links and search results in the review stage only (components/prototype/demo-catalogue.ts, demoShown). At
// the production stage none of them is served: no page, no card on a listing that lists records of their categories, no
// link on Home, a brand page, a space or the Collections index, no search result and no sitemap line, in either language.
// Run over a copy of content/ in which a sanitary collection (Flaminia App), a furniture collection (Zebis Smile) and the
// demo models' brand (Kronos, with Kore) are published (tests/fixtures/production-content.ts), so that their listings and
// the brand page list records beside where the samples stood. tests/prototype/sample-pages.test.tsx holds the review stage.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  }),
  redirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  }),
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import BrandRoute from "@/app/[locale]/(site)/brands/[brand]/page";
import CollectionsRoute from "@/app/[locale]/(site)/collections/page";
import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import SpaceRoute from "@/app/[locale]/(site)/spaces/[space]/page";
import sitemap from "@/app/sitemap";
import { HomePage } from "@/components/floor-bath/home/HomePage";
import { categoryProducts } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { demoCategoryPhoto, demoProductSlugs, demoSearchEntries, demoShown } from "@/components/prototype/demo-catalogue";
import { productPageSlugs } from "@/components/prototype/product-pages";
import { mergeSearchIndex } from "@/components/prototype/search-index";
import { servedPagePaths } from "@/components/prototype/site-pages";
import { getSearchIndex, getStage } from "@/lib/content";
import { publishedCopy, type Publication } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
const ORIGIN = "https://www.example.test";
const LOCALES = ["el", "en"] as const;

/** The three sample pages, by their product address's last segment, and the names their cards and results carry. */
const SAMPLES = ["dave-cabinet-highline", "dave-cabinet-backwall", "flow"] as const;
const NAMES = ["Dave Cabinet Highline", "Dave Cabinet Backwall", "Flow"] as const;
const SAMPLE_PATH = /\/products\/(?:dave-cabinet-highline|dave-cabinet-backwall|flow)(?:[/?#]|$)/u;

/** A product of the published collections that a record with flags, or a record naming one, keeps back. */
function heldBack(collections: readonly string[]): readonly string[] {
  const products = readdirSync(join(ROOT, "content", "products"))
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(ROOT, "content", "products", name), "utf8")) as { slug: string; collection?: string; flags?: readonly string[]; related?: readonly { id: string }[] })
    .filter((product) => product.collection !== undefined && collections.includes(product.collection));
  const flagged = new Set(products.filter((product) => (product.flags ?? []).length > 0).map((product) => product.slug));
  const naming = products.filter((product) => (product.related ?? []).some((ref) => flagged.has(ref.id))).map((product) => product.slug);
  return [...flagged, ...naming].map((slug) => `products/${slug}`);
}

const COLLECTIONS = ["ceramica-flaminia-app", "zebis-smile", "kronos-kore"];
const PUBLICATION: Publication = {
  records: ["brands/ceramica-flaminia", "collections/ceramica-flaminia-app", "brands/zebis", "collections/zebis-smile", "brands/kronos", "collections/kronos-kore"],
  holdBack: heldBack(COLLECTIONS),
};

let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "sample-pages-production-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site, PUBLICATION);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", ORIGIN);
  vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", "");
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(site, { recursive: true, force: true });
});

/** A route's page, rendered (a view that is an async server component called first). */
async function route(page: Promise<unknown>, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const type = element.type as unknown;
  const resolved = typeof type === "function" && type.constructor.name === "AsyncFunction" ? ((await (type as (props: unknown) => Promise<ReactElement>)(element.props)) as ReactElement) : element;
  return renderClient(resolved, { locale }).container;
}

/** A category's page, its frame an async server component rendered by calling it. */
async function category(id: string, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await CategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

const hrefs = (container: HTMLElement): readonly string[] => [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");
const params = <T extends Record<string, string>>(values: T) => ({ params: Promise.resolve(values) });

/** What a page says of the samples: links to their pages, and their names. */
function sampleTraces(container: HTMLElement): readonly string[] {
  return [...hrefs(container).filter((href) => SAMPLE_PATH.test(href)), ...NAMES.filter((name) => name !== "Flow" && container.textContent?.includes(name))];
}

describe("the three sample pages at the production stage", () => {
  it("runs the production stage, with the demo off", () => {
    expect(getStage()).toBe("production");
    expect(demoShown()).toBe(false);
    expect(demoProductSlugs()).toEqual([]);
  });

  it("serves no sample page, in either language", async () => {
    expect((await productPageSlugs()).filter((slug) => (SAMPLES as readonly string[]).includes(slug))).toEqual([]);
    for (const locale of LOCALES) {
      for (const product of SAMPLES) await expect(ProductRoute(params({ locale, product }))).rejects.toThrow(/404/u);
    }
  });

  it("lists no sample card where its category lists records: the furniture and the sanitary ware", async () => {
    for (const locale of LOCALES) {
      expect((await categoryProducts("furniture", locale)).map((product) => product.id)).not.toEqual(expect.arrayContaining(["highline"]));
      for (const id of ["furniture", "sanitary"]) {
        const products = (await categoryProducts(id, locale)).map((product) => product.id);
        expect(products.length, id).toBeGreaterThan(0);
        expect(products.filter((product) => ["highline", "backwall", "flow"].includes(product)), id).toEqual([]);
        const page = await category(id, locale);
        expect(page.querySelectorAll("article").length, id).toBeGreaterThan(0);
        expect(sampleTraces(page), id).toEqual([]);
        cleanup();
      }
    }
  });

  it("links no sample page from Home, the brand page of their maker, the bathroom space or the Collections index", async () => {
    for (const locale of LOCALES) {
      const pages = [
        await route(HomePage({ locale }), locale),
        await route(BrandRoute(params({ locale, brand: "kronos" })), locale),
        await route(SpaceRoute(params({ locale, space: "bathroom" })), locale),
        await route(CollectionsRoute(params({ locale })), locale),
      ];
      for (const page of pages) expect(sampleTraces(page)).toEqual([]);
      cleanup();
    }
  });

  it("shows no sample's photograph as the furniture's on Home", async () => {
    for (const locale of LOCALES) {
      expect(demoCategoryPhoto("furniture", locale)).toBeUndefined();
      const furniture = (await categoryEntries(locale)).find((entry) => entry.id === "furniture");
      expect(furniture?.image?.src ?? "").not.toMatch(/highline|backwall|ds-preview|design-system/u);
    }
  });

  it("finds no sample in the search, by its name or its address", async () => {
    for (const locale of LOCALES) {
      expect(demoSearchEntries(locale)).toEqual([]);
      const index = mergeSearchIndex(demoSearchEntries(locale), await getSearchIndex(locale));
      expect(index.length).toBeGreaterThan(0);
      expect(index.filter((entry) => SAMPLE_PATH.test(entry.href) || (NAMES as readonly string[]).includes(entry.name))).toEqual([]);
    }
  });

  it("puts no sample page in the sitemap, which lists the published records", async () => {
    expect((await servedPagePaths()).filter((path) => SAMPLE_PATH.test(path))).toEqual([]);
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toContain(`${ORIGIN}/collections/ceramica-flaminia-app`);
    expect(urls).toContain(`${ORIGIN}/en/collections/zebis-smile`);
    expect(urls.filter((url) => SAMPLE_PATH.test(new URL(url).pathname))).toEqual([]);
  });
});
