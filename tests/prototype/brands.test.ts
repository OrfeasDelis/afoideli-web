import { describe, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { BRANDS, brandCategoryLine, brandPageHref } from "@/components/prototype/brands";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { brandHref, isSoon } from "@/components/prototype/nav";

const WITH_PAGE = ["kronos", "florim", "zucchetti", "ceramica-cielo", "fantini", "scavolini"];

describe("the brand list", () => {
  test("holds the seventeen brands in order, with unique ids", () => {
    expect(BRANDS.map((brand) => brand.name)).toEqual([
      "Zucchetti", "Ceramica Cielo", "Kronos", "Florim", "Antonio Lupi", "Fantini", "Fima", "Quadro", "Treemme", "Nicolazzi",
      "Effe", "Scavolini", "Original Parquet", "Euval", "Inda", "Tubes", "Ceràmica Ferrés",
    ]);
    expect(new Set(BRANDS.map((brand) => brand.id)).size).toBe(BRANDS.length);
  });

  test("has an address exactly for the six brands with a page, in each language", () => {
    expect(BRANDS.filter((brand) => brand.hasPage).map((brand) => brand.id).sort()).toEqual([...WITH_PAGE].sort());
    for (const locale of ["el", "en"] as const) {
      for (const brand of BRANDS) expect(brandPageHref(brand, locale)).toBe(WITH_PAGE.includes(brand.id) ? brandHref(brand.id, locale) : undefined);
      expect(BRANDS.every((brand) => !isSoon(brandPageHref(brand, locale) ?? ""))).toBe(true);
    }
    expect(brandPageHref(BRANDS.find((brand) => brand.id === "kronos")!, "en")).toBe("/en/brands/kronos");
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
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "euval")!, "el")).toBe("Terrazzo");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fantini")!, "el")).toBe("Μπαταρίες");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fima")!, "el")).toBe("");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fantini")!, "en")).toBe("Taps");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "euval")!, "en")).toBe("Terrazzo");
  });

  test("never lists the placeholder seed brands", () => {
    expect(BRANDS.some((brand) => /^brand-/.test(brand.id))).toBe(false);
  });
});
