import { describe, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { BRANDS, brandCategoryLine, brandPageHref, linkedBrands } from "@/components/prototype/brands";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { isSoon } from "@/components/prototype/nav";
import { listBrands } from "@/lib/content";
import { SLUG_PATTERN } from "@/lib/content/constants";

/**
 * The brands whose page is served in the review stage: the demo's two, those of the client's list with a record, and the
 * brands with a record he did not list (S-02). Every brand record has its page, so they are the brand records, read from
 * the records (wave 8, RD-05: written out by hand, each new maker meant an edit here); the demo's two have records too.
 */
const WITH_PAGE = (await listBrands("el")).items.map((card) => card.slug);

describe("the brand list", () => {
  test("holds the seventeen brands in order, with unique ids", () => {
    expect(BRANDS.map((brand) => brand.name)).toEqual([
      "Zucchetti", "Ceramica Cielo", "Kronos", "Florim", "Antonio Lupi", "Fantini", "Fima", "Quadro", "Treemme", "Nicolazzi",
      "Effe", "Scavolini", "Original Parquet", "Euval", "Inda", "Tubes", "Ceràmica Ferrés",
    ]);
    expect(new Set(BRANDS.map((brand) => brand.id)).size).toBe(BRANDS.length);
  });

  test("has an address exactly for the brands whose page is served, in each language (round 17: read from the records)", async () => {
    expect(BRANDS.some((brand) => brand.hasPage)).toBe(false);
    const linked = await linkedBrands();
    expect(linked.filter((brand) => brand.hasPage).map((brand) => brand.id).sort()).toEqual([...WITH_PAGE].sort());
    expect(WITH_PAGE).toEqual(expect.arrayContaining(["kronos", "florim"]));
    for (const locale of ["el", "en"] as const) {
      for (const brand of linked) expect(brandPageHref(brand, locale)).toBe(WITH_PAGE.includes(brand.id) ? `${locale === "el" ? "" : "/en"}/brands/${brand.id}` : undefined);
      expect(linked.every((brand) => !isSoon(brandPageHref(brand, locale) ?? ""))).toBe(true);
    }
  });

  test("files a brand only under the categories the mapping names it in", () => {
    for (const brand of BRANDS) {
      const named = Object.entries(CATEGORY_BRAND_LINES).filter(([, line]) => (line ?? "").split(" · ").includes(brand.name)).map(([id]) => id);
      expect(brand.categories).toEqual(named);
    }
    expect(BRANDS.find((brand) => brand.id === "fantini")?.categories).toEqual(["taps"]);
    expect(BRANDS.find((brand) => brand.id === "fima")?.categories).toEqual([]);
    expect(BRANDS.find((brand) => brand.id === "kronos")?.categories).toEqual(["tiles"]);
  });

  test("writes the categories as a line, empty for none", () => {
    // Wave 6: Euval, named in Terrazzo, stands under Natural materials, where terrazzo moved.
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "euval")!, "el")).toBe("Φυσικά υλικά");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fantini")!, "el")).toBe("Μπαταρίες");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fima")!, "el")).toBe("");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fantini")!, "en")).toBe("Taps");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "euval")!, "en")).toBe("Natural materials");
  });

  // Round 17, wave 8, phase two: an id is written as a record's slug is (SLUG_PATTERN), accents left off, so that a brand
  // record of a listed maker joins its entry, and its logo file's address needs no escape (proxy.ts answers one 400).
  test("writes each brand's id as a record's slug is written: lower case, accents left off, words joined by hyphens", () => {
    for (const brand of BRANDS) expect(SLUG_PATTERN.test(brand.id), `${brand.name}: ${brand.id}`).toBe(true);
  });

  test("never lists the placeholder seed brands", () => {
    expect(BRANDS.some((brand) => /^brand-/.test(brand.id))).toBe(false);
  });
});
