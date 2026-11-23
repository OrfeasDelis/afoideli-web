// @vitest-environment jsdom
// Home's category tiles at the production stage (round 17, wave 8), over a copy of content/ in which a handful of records
// are published (tests/fixtures/production-content.ts). CN-04: a category with published records shows its own first
// record's photograph; a category with none shows its round 12 photograph only once credits.json records its rights as
// cleared, and its page credits no photograph it does not show. BR-04: a tile names only the brands of the published
// collections its category lists, and (wave 9, the owner's «Name those brands too») of its published products that belong
// to no collection. Every expectation is read from the published records and from credits.json. No record of the real
// content/ is published by this test.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, rmSync } from "node:fs";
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
  permanentRedirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  },
  redirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  },
  usePathname: (): string | null => null,
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { linkedBrands } from "@/components/prototype/brands";
import { categoryCollections, cataloguePresence, holds, recordProducts } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { EmptyCategoryView } from "@/components/prototype/CategoryViews";
import { getStage, listCollections, listProducts } from "@/lib/content";
import credits from "@/components/prototype/category-credits.json";
import { publishedCopy } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "category-tiles-production-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", "https://www.example.test");
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

/** The categories that hold something at this stage. */
async function heldCategories(): Promise<ReadonlySet<string>> {
  const presence = await cataloguePresence("el");
  return new Set([...presence.keys()].filter((id) => holds(presence.get(id))));
}

describe("Home's category tiles at the production stage (CN-04)", () => {
  it("shows a category with published records with the photograph of its first published record", async () => {
    expect(getStage()).toBe("production");
    const held = await heldCategories();
    expect(held.size).toBeGreaterThan(0);
    for (const locale of ["el", "en"] as const) {
      for (const entry of await categoryEntries(locale)) {
        if (!held.has(entry.id)) continue;
        const collection = (await listCollections("el", { category: entry.id })).items.find((card) => card.image !== null);
        const product = (await listProducts("el", { category: entry.id })).items.find((card) => card.image !== null);
        const src = collection?.image?.src ?? product?.image?.src;
        expect(entry.image?.src, `${entry.id} ${locale}`).toBe(src);
      }
    }
  }, 30_000);

  it("shows no round 12 photograph whose rights credits.json does not record as cleared, and credits none", async () => {
    const held = await heldCategories();
    const entries = await categoryEntries("el");
    const empty = entries.filter((entry) => !held.has(entry.id));
    expect(empty.length).toBeGreaterThan(0);
    for (const entry of empty) {
      const credit = credits.find((item) => item.id === entry.id);
      if (credit === undefined || credit.rights === "cleared") continue;
      expect(entry.image, entry.id).toBeNull();
      cleanup();
      const element = (await EmptyCategoryView({ id: entry.id, locale: "el" })) as ReactElement<Record<string, unknown>>;
      const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
      const { container } = renderClient(await frame(element.props), { locale: "el" });
      expect(container.querySelector("figcaption"), entry.id).toBeNull();
      expect(container.querySelector(`img[src*="/categories/"]`), entry.id).toBeNull();
    }
  }, 30_000);
});

describe("the brands on Home's category tiles at the production stage (BR-04; wave 9, «Name those brands too»)", () => {
  it("name only the brands of the published collections and products of no collection each category lists, and none where it lists none", async () => {
    const brands = await linkedBrands();
    let bare = 0;
    for (const entry of await categoryEntries("el")) {
      const [collections, products] = await Promise.all([categoryCollections(entry.id, "el"), recordProducts(entry.id, "el")]);
      const listed = new Set([...collections.map(({ view }) => view.brand.slug), ...products.filter((product) => product.collection === null).map((product) => product.brand.slug)]);
      if (listed.size === 0) bare += 1;
      expect(entry.line, entry.id).toBe(brands.filter((brand) => listed.has(brand.id)).map((brand) => brand.name).join(" · "));
    }
    expect(bare).toBeGreaterThan(0);
  }, 30_000);
});
