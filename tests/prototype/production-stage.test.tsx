// @vitest-environment jsdom
// The production stage serves the site (round 17, R-17): run over a copy of content/ in which a handful of records are
// published (tests/fixtures/production-content.ts: the site record, Tubes TERRE, Kronos Kore and Zucchetti Octo X with
// their brands and products, two Zucchetti accessories, the Peristeri showroom), every page renders, a published record
// appears everywhere it belongs, and a record the publish gate holds back (every other record, a product with flags, the
// products that name it) and the design system's demo pages appear nowhere and answer Not found. No record of the real
// content/ is published by this test.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, rmSync } from "node:fs";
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
  // The enquiry form reads the page's address (components/ui/EnquiryForm/page-path.ts); outside a router there is none.
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import BrandRoute from "@/app/[locale]/(site)/brands/[brand]/page";
import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import { HomePage } from "@/components/floor-bath/home/HomePage";
import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { linkedBrands } from "@/components/prototype/brands";
import { allCollections, categoryProducts } from "@/components/prototype/catalogue-records";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { collectionPageSlugs } from "@/components/prototype/collection-pages";
import { demoSearchEntries, demoShown } from "@/components/prototype/demo-catalogue";
import { productPageSlugs } from "@/components/prototype/product-pages";
import { mergeSearchIndex } from "@/components/prototype/search-index";
import { getSearchIndex, getSite, getStage, listShowrooms } from "@/lib/content";
import { redirectsIn, redirectTable } from "@/lib/content/redirects";
import { publishedCopy } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "production-stage-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", "https://www.example.test");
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

const PUBLISHED_COLLECTIONS = ["kronos-kore", "tubes-terre", "zucchetti-octo-x"];
const HELD_BACK = ["zucchetti-zox379", "zucchetti-zox417", "zucchetti-zox5737"];

/** A route's page, rendered (a view that is an async server component called first); it throws as Next.js's notFound does for a page that is not served. */
async function route(page: Promise<unknown>, locale: "el" | "en" = "el"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const type = element.type as unknown;
  const resolved = typeof type === "function" && type.constructor.name === "AsyncFunction" ? ((await (type as (props: unknown) => Promise<ReactElement>)(element.props)) as ReactElement) : element;
  return renderClient(resolved, { locale }).container;
}

/** A category's page, its frame an async server component rendered by calling it. */
async function category(id: string, locale: "el" | "en" = "el"): Promise<HTMLElement> {
  const element = (await CategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

const hrefs = (container: HTMLElement): readonly string[] => [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");

describe("the production stage", () => {
  it("serves the site record and the published records alone, and the demo's pages not at all", async () => {
    expect(getStage()).toBe("production");
    expect((await getSite("el")).company.name).toBe("Αφοί Δελή Ε.Ε.");
    expect(demoShown()).toBe(false);
    expect((await allCollections("el")).map(({ view }) => view.slug).sort()).toEqual(PUBLISHED_COLLECTIONS);
    expect([...(await brandPageSlugs())].sort()).toEqual(["kronos", "tubes", "zucchetti"]);
    expect((await collectionPageSlugs()).filter((slug) => !["kore", "giant", "crush", "pierre-vive", "sensiterre"].includes(slug)).sort()).toEqual(PUBLISHED_COLLECTIONS);
    const products = await productPageSlugs();
    for (const slug of [...HELD_BACK, "flow", "dave-cabinet-highline", "pierre-vive-vestige", "fantini-nostromo-24028436"]) expect(products).not.toContain(slug);
    expect(products).toContain("zucchetti-zox564");
    expect((await listShowrooms("el")).items.map((room) => room.slug)).toEqual(["peristeri"]);
  });

  it("lists a published record on its category's page, and nothing the gate holds back", async () => {
    const taps = await category("taps");
    expect(hrefs(taps)).toContain("/collections/zucchetti-octo-x");
    expect(hrefs(taps)).toContain("/products/zucchetti-zox564");
    for (const slug of HELD_BACK) expect(hrefs(taps)).not.toContain(`/products/${slug}`);
    expect(hrefs(taps).filter((href) => href.includes("fantini") || href.includes("treemme"))).toEqual([]);
    cleanup();
    const tiles = await category("tiles");
    expect(tiles.querySelectorAll(".ad-grid--collections article, article")).toHaveLength(1);
    expect(hrefs(tiles)).toContain("/collections/kronos-kore");
    expect(hrefs(tiles).filter((href) => /pierre-vive|sensiterre|giant|crush|glam-luxe|mutina/u.test(href))).toEqual([]);
    cleanup();
    const radiators = await category("radiators", "en");
    expect(hrefs(radiators)).toContain("/en/collections/tubes-terre");
  });

  it("shows a category that holds nothing published as the empty category's page, not an empty listing", async () => {
    const sanitary = await category("sanitary");
    expect(sanitary).toHaveTextContent("Τα προϊόντα αυτής της κατηγορίας δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.");
    expect(sanitary.querySelectorAll('section[aria-labelledby="sanitary-products"]')).toHaveLength(0);
    cleanup();
    const furniture = await category("furniture");
    expect(hrefs(furniture).filter((href) => href.includes("dave-cabinet"))).toEqual([]);
  });

  it("renders the published records' pages and answers Not found for every other address", async () => {
    const page = (collection: string) => CollectionRoute({ params: Promise.resolve({ locale: "el", collection }) });
    expect((await route(page("tubes-terre"))).querySelector("h1")).toHaveTextContent("TERRE");
    for (const hidden of ["fantini-nostromo", "ceramica-cielo-itaca", "kronos-pierre-vive", "florim-sensiterre"]) await expect(page(hidden)).rejects.toThrow(/404/u);
    // The demo's old addresses lead to the records that replaced them (round 17, wave 3), which this stage holds back,
    // through content/site/redirects.json before any route (wave 8, CN-25): the route itself answers Not found.
    expect(redirectTable(redirectsIn(join(site, "content"))).lookup("/collections/pierre-vive", "")).toBe("/collections/kronos-pierre-vive");
    await expect(page("pierre-vive")).rejects.toThrow(/404/u);
    const product = (slug: string) => ProductRoute({ params: Promise.resolve({ locale: "en", product: slug }) });
    expect((await route(product("zucchetti-zox564"), "en")).querySelector("h1")).toHaveTextContent("ZOX564");
    // Octo X's configurator stands on its collection page (D-09): its product address leads there while the collection is served.
    await expect(product("zucchetti-octo-x")).rejects.toThrow("NEXT_REDIRECT;permanent;/en/collections/zucchetti-octo-x#configurator");
    for (const hidden of [...HELD_BACK, "dave-cabinet-highline", "flow"]) await expect(product(hidden)).rejects.toThrow(/404/u);
    const brand = (slug: string) => BrandRoute({ params: Promise.resolve({ locale: "el", brand: slug }) });
    expect((await route(brand("kronos"))).querySelector("h1")).toHaveTextContent("Kronos");
    for (const hidden of ["fantini", "florim", "brand-a"]) await expect(brand(hidden)).rejects.toThrow(/404/u);
  });

  it("searches the published records alone, in both languages", async () => {
    for (const locale of ["el", "en"] as const) {
      expect(demoSearchEntries(locale)).toEqual([]);
      const index = mergeSearchIndex(demoSearchEntries(locale), await getSearchIndex(locale));
      const found = index.map((entry) => entry.href);
      const prefix = locale === "el" ? "" : "/en";
      expect(found).toContain(`${prefix}/collections/tubes-terre`);
      expect(found).toContain(`${prefix}/products/zucchetti-zox564`);
      for (const slug of HELD_BACK) expect(found).not.toContain(`${prefix}/products/${slug}`);
      expect(found.filter((href) => /fantini|treemme|ceramica|pierre-vive|flow/u.test(href))).toEqual([]);
    }
  });

  it("renders Home, linking only the brands whose page is served", async () => {
    const container = await route(HomePage({ locale: "el" }));
    expect(container.querySelector("h1")).not.toBeNull();
    const brands = await linkedBrands();
    expect(brands.filter((brand) => brand.hasPage).map((brand) => brand.id).sort()).toEqual(["kronos", "tubes", "zucchetti"]);
    expect([...new Set(hrefs(container).filter((href) => href.startsWith("/brands/")))].sort()).toEqual(["/brands/kronos", "/brands/tubes", "/brands/zucchetti"]);
  });

  it("lists in each category's products only what is published", async () => {
    expect((await categoryProducts("taps", "el")).map((product) => product.id).filter((id) => HELD_BACK.includes(id))).toEqual([]);
    expect(await categoryProducts("sanitary", "el")).toEqual([]);
  });
});
