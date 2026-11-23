// @vitest-environment jsdom
// Products that belong to no collection at the production stage (round 17, wave 8, BR-06), over a copy of content/ in which
// the test publication (tests/fixtures/production-content.ts) and two products of no collection of a category that has no
// published collection are published: the category holds those products alone, so Home shows its tile with a published
// product's photograph, names their brand (wave 9, the owner's «Name those brands too») and leads to its page, the page
// lists them (it is not the empty category's page), and their brand's page leads to it. The two are chosen from the records (the first pair of such products of one category that
// name only each other as related), never by name. No record of the real content/ is published by this test.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
  permanentRedirect: vi.fn(),
  redirect: vi.fn(),
  usePathname: (): string | null => null,
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { linkedBrands } from "@/components/prototype/brands";
import { categoryEntries } from "@/components/prototype/categories";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { categoryHref } from "@/components/prototype/nav";
import { getStage, listCollections, listProducts } from "@/lib/content";
import { publishedCopy, TEST_PUBLICATION } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");

interface StoredProduct {
  readonly slug: string;
  readonly brand: string;
  readonly collection: string | null;
  readonly category: string | null;
  readonly flags?: readonly string[];
  readonly related?: readonly { readonly type: string; readonly id: string }[];
}

/** Two products of no collection, of one category no collection of the test publication is filed in, naming only each other. */
function pair(): { readonly category: string; readonly slugs: readonly [string, string]; readonly brand: string } {
  const dir = join(ROOT, "content", "products");
  const products = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as StoredProduct);
  const published = new Set(TEST_PUBLICATION.records.filter((path) => path.startsWith("collections/")).map((path) => path.slice("collections/".length)));
  const publishedCategories = new Set(
    readdirSync(join(ROOT, "content", "collections"))
      .map((name) => JSON.parse(readFileSync(join(ROOT, "content", "collections", name), "utf8")) as { slug: string; category: string | null })
      .filter((collection) => published.has(collection.slug))
      .map((collection) => collection.category),
  );
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  for (const product of products) {
    if (product.collection !== null || product.category === null || publishedCategories.has(product.category) || product.flags !== undefined) continue;
    const related = (product.related ?? []).map((ref) => ref.id);
    const [other] = related;
    const partner = other === undefined ? undefined : bySlug.get(other);
    if (related.length !== 1 || partner === undefined || partner.collection !== null || partner.category !== product.category) continue;
    if ((partner.related ?? []).some((ref) => ref.id !== product.slug)) continue;
    return { category: product.category, slugs: [product.slug, partner.slug], brand: product.brand };
  }
  throw new Error("the records hold no such pair");
}

let site: string;
let chosen: ReturnType<typeof pair>;

beforeAll(() => {
  chosen = pair();
  site = mkdtempSync(join(tmpdir(), "loose-products-production-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site, {
    records: [...TEST_PUBLICATION.records, ...chosen.slugs.map((slug) => `products/${slug}`)],
    holdBack: TEST_PUBLICATION.holdBack,
  });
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

const hrefs = (container: HTMLElement): ReadonlySet<string> => new Set([...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? ""));

describe("products of no collection at the production stage (BR-06)", () => {
  it("fill a category that has no published collection: Home's tile shows a published product's photograph, names their brand and leads to the page", async () => {
    expect(getStage()).toBe("production");
    expect((await listCollections("el", { category: chosen.category })).items).toEqual([]);
    const cards = (await listProducts("el", { category: chosen.category })).items;
    expect(cards.map((card) => card.slug).sort()).toEqual([...chosen.slugs].sort());
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === chosen.category);
    expect(entry?.href).toBe(categoryHref(chosen.category, "el"));
    expect(cards.map((card) => card.image?.src)).toContain(entry?.image?.src);
    // Wave 9 (the owner's «Name those brands too»): the tile names the brand whose products of no collection it lists.
    expect(entry?.line).toBe((await linkedBrands()).find((brand) => brand.id === chosen.brand)?.name);
  });

  it("are listed on their category's page, which is not the empty category's", async () => {
    const element = (await CategoryView({ id: chosen.category, locale: "el" })) as ReactElement<Record<string, unknown>>;
    const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
    const { container } = renderClient(await frame(element.props), { locale: "el" });
    const links = hrefs(container);
    for (const card of (await listProducts("el", { category: chosen.category })).items) expect(links.has(card.href), card.slug).toBe(true);
    expect(container.querySelector("#also-see")).toBeNull();
  });

  it("are reached from their brand's page", async () => {
    const page = await BrandRecordView({ id: chosen.brand, locale: "el" });
    if (page === null) throw new Error("no brand page");
    expect(hrefs(renderClient(page).container).has(categoryHref(chosen.category, "el"))).toBe(true);
  });
});
