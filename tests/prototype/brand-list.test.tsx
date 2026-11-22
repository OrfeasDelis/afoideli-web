// @vitest-environment jsdom
// The owner's answer S-02 (round 17): a brand that has a record but is not on his list of seventeen (Decor Walther, Ceramica
// Flaminia, Mutina, and any later one) joins the Brands index and Home's line of brands, after the seventeen, which keep
// their order. A brand is filed under the categories the owner names it in and those its served records are filed in; its
// count, its page and its categories come from the records, in both languages; a placeholder seed is never listed.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { BRANDS, brandCategoryLine, linkedBrands } from "@/components/prototype/brands";
import { BrandsIndexView } from "@/components/prototype/BrandViews";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { categoryEntries } from "@/components/prototype/categories";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { navCategories, navCategoryIds } from "@/components/prototype/nav";
import { listBrands, listCollections, listProducts } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const OWNER = BRANDS.map((brand) => brand.name);
const OWNER_IDS = new Set(BRANDS.map((brand) => brand.id));
/**
 * The brands with a record that are not among the owner's seventeen, in the content layer's order, from the records
 * (wave 8, RD-05: written out by hand, each new maker meant an edit here).
 */
const ADDED = (await listBrands("el")).items.filter((card) => !OWNER_IDS.has(card.slug));
const EXTRA = ADDED.map((card) => card.name);
/** Each brand's categories that its served collections or products are filed in, in the category list's order. */
const RECORDED: ReadonlyMap<string, readonly string[]> = await (async () => {
  const byBrand = new Map<string, string[]>();
  for (const category of navCategoryIds()) {
    const [collections, products] = await Promise.all([listCollections("el", { category }), listProducts("el", { category })]);
    for (const slug of new Set([...collections.items, ...products.items].map((card) => card.brand.slug))) byBrand.set(slug, [...(byBrand.get(slug) ?? []), category]);
  }
  return byBrand;
})();
const label = (category: string, locale: "el" | "en"): string => navCategories(locale).find((entry) => entry.id === category)?.label ?? category;

describe("the brand list", () => {
  it("is the owner's seventeen in his order, then each brand that has a record and is not among them", async () => {
    const linked = await linkedBrands();
    expect(linked.slice(0, OWNER.length).map((brand) => brand.name)).toEqual(OWNER);
    expect(linked.slice(OWNER.length).map((brand) => brand.name)).toEqual(EXTRA);
    expect(linked.some((brand) => brand.name.includes("[PLACEHOLDER]"))).toBe(false);
  });

  it("gives each added brand its page and the categories its records are filed in, in both languages", async () => {
    const linked = await linkedBrands();
    for (const { slug } of ADDED) {
      const brand = linked.find((entry) => entry.id === slug);
      const categories = RECORDED.get(slug) ?? [];
      expect(brand?.hasPage, slug).toBe(true);
      expect(brand?.categories, slug).toEqual(categories);
      for (const locale of ["el", "en"] as const) expect(brand === undefined ? "" : brandCategoryLine(brand, locale), slug).toBe(categories.map((id) => label(id, locale)).join(" · "));
    }
    const walther = linked.find((brand) => brand.id === "decor-walther");
    expect(walther === undefined ? "" : brandCategoryLine(walther, "el")).toContain("Αξεσουάρ");
    expect(walther === undefined ? "" : brandCategoryLine(walther, "en")).toContain("Accessories");
    const mutina = linked.find((brand) => brand.id === "mutina");
    expect(mutina === undefined ? "" : brandCategoryLine(mutina, "el")).toContain("Πλακάκια · Σκίαστρα");
  });

  it("files one of the seventeen under the categories its records are filed in too, after those the owner named", async () => {
    const linked = await linkedBrands();
    for (const owner of BRANDS) {
      const recorded = (RECORDED.get(owner.id) ?? []).filter((id) => !owner.categories.includes(id));
      expect(linked.find((brand) => brand.id === owner.id)?.categories, owner.id).toEqual([...owner.categories, ...recorded]);
    }
    expect(linked.find((brand) => brand.id === "treemme")?.categories).toContain("taps");
    expect(linked.find((brand) => brand.id === "kronos")?.categories).toContain("tiles");
  });
});

describe("the Brands index", () => {
  it.each(["el", "en"] as const)("lists every brand, counts them and links each added one to its page (%s)", async (locale) => {
    const page = (await BrandsIndexView({ locale })) as ReactElement;
    const { container } = renderClient(page, { locale });
    const prefix = locale === "el" ? "" : "/en";
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(`${OWNER.length + EXTRA.length} brands`);
    for (const name of [...OWNER, ...EXTRA]) expect(container).toHaveTextContent(name);
    for (const { slug } of ADDED) expect(container.querySelector(`a[href="${prefix}/brands/${slug}"]`), slug).not.toBeNull();
    expect(container.querySelector(`a[href="${prefix}/brands/decor-walther"]`)).not.toBeNull();
  });
});

describe("an added brand's page", () => {
  it("names the categories its records are filed in above its name", async () => {
    const page = await BrandRecordView({ id: "ceramica-flaminia", locale: "el" });
    if (page === null) throw new Error("no page for Ceramica Flaminia");
    const { container } = renderClient(page);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ceramica Flaminia");
    expect(container.querySelector(".kicker")).toHaveTextContent("Είδη υγιεινής");
  });
});

describe("Home's category tiles", () => {
  it("name the owner's brands of a category, then the brands its records add", async () => {
    const entries = await categoryEntries("el");
    const list = await linkedBrands();
    for (const entry of entries) {
      const named = (CATEGORY_BRAND_LINES[entry.id as keyof typeof CATEGORY_BRAND_LINES] ?? "").split(" · ").filter((name) => name !== "");
      const added = list.filter((brand) => (RECORDED.get(brand.id) ?? []).includes(entry.id) && !named.includes(brand.name)).map((brand) => brand.name);
      expect(entry.line, entry.id).toBe([...named, ...added].join(" · "));
    }
    const line = (id: string): string => entries.find((entry) => entry.id === id)?.line ?? "";
    expect(line("tiles")).toContain("Kronos · Florim · Mutina");
    expect(line("taps")).toContain("Zucchetti · Fantini · Treemme");
    expect(line("accessories")).toContain("Decor Walther");
  });
});
