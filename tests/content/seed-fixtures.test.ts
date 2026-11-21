// The placeholder seed out of the served content (round 17, R-14): its three brands, six collections, eighteen products,
// eight page records and four stories are test fixtures under tests/fixtures/seed/, so content/ holds no placeholder record
// and none of their addresses has a page; the seed tests read them from the fixtures (seed-files.ts).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { collectionPageSlugs } from "@/components/prototype/collection-pages";
import { productPageSlugs } from "@/components/prototype/product-pages";
import { getBrand, getCollection, getPage, getProduct, listStories } from "@/lib/content";
import { CONTENT_DIR, SEED_DIR } from "./seed-files";

function jsonFiles(dir: string): readonly string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return jsonFiles(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}

describe("the placeholder seed", () => {
  it("is a test fixture: 3 brands, 6 collections, 18 products, 8 page records and 4 stories, all placeholders", () => {
    const files = jsonFiles(SEED_DIR);
    expect(files).toHaveLength(3 + 6 + 18 + 8 + 4);
    for (const file of files) expect((JSON.parse(readFileSync(file, "utf8")) as { status: string }).status, file).toBe("placeholder");
  });

  it("is no longer in content/, which holds no placeholder record at all", () => {
    const placeholders = jsonFiles(CONTENT_DIR).filter((file) => (JSON.parse(readFileSync(file, "utf8")) as { status?: string }).status === "placeholder");
    expect(placeholders).toEqual([]);
  });

  it("has no page: its brands, collections and products answer Not found, and no page or story record is served", async () => {
    expect((await brandPageSlugs()).filter((slug) => slug.startsWith("brand-"))).toEqual([]);
    expect((await collectionPageSlugs()).filter((slug) => slug.startsWith("brand-"))).toEqual([]);
    expect((await productPageSlugs()).filter((slug) => slug.startsWith("brand-"))).toEqual([]);
    for (const locale of ["el", "en"] as const) {
      expect(await getBrand(locale, "brand-a")).toBeNull();
      expect(await getCollection(locale, "brand-a-collection-1")).toBeNull();
      expect(await getProduct(locale, "brand-a-product-1")).toBeNull();
      expect(await getPage(locale, "home")).toBeNull();
      expect((await listStories(locale)).items).toEqual([]);
    }
  });
});
