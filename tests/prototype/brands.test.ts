import { describe, expect, test } from "vitest";
import { BRANDS, brandCategoryLine, pickPhotograph } from "@/components/prototype/brands";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { brandHref, HREF } from "@/components/prototype/nav";

const WITH_PAGE = ["kronos", "florim", "zucchetti", "ceramica-cielo", "fantini", "scavolini"];

describe("the brand list", () => {
  test("holds the seventeen brands in order, with unique ids", () => {
    expect(BRANDS.map((brand) => brand.name)).toEqual([
      "Zucchetti", "Ceramica Cielo", "Kronos", "Florim", "Antonio Lupi", "Fantini", "Fima", "Quadro", "Treemme", "Nicolazzi",
      "Effe", "Scavolini", "Original Parquet", "Euval", "Inda", "Tubes", "Ceràmica Ferrés",
    ]);
    expect(new Set(BRANDS.map((brand) => brand.id)).size).toBe(BRANDS.length);
  });

  test("has an address exactly for the six brands with a page", () => {
    expect(BRANDS.filter((brand) => brand.href !== undefined).map((brand) => brand.id).sort()).toEqual([...WITH_PAGE].sort());
    for (const brand of BRANDS) expect(brand.href).toBe(WITH_PAGE.includes(brand.id) ? brandHref(brand.id) : undefined);
    expect(BRANDS.every((brand) => brand.href !== HREF.soon)).toBe(true);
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
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "euval")!)).toBe("Terrazzo");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fantini")!)).toBe("Μπαταρίες");
    expect(brandCategoryLine(BRANDS.find((brand) => brand.id === "fima")!)).toBe("");
  });

  test("never lists the placeholder seed brands", () => {
    expect(BRANDS.some((brand) => /^brand-/.test(brand.id))).toBe(false);
  });
});

describe("a brand's photograph", () => {
  test("takes the hero first, then the collection's card image, then nothing", () => {
    expect(pickPhotograph("hero", "card")).toBe("hero");
    expect(pickPhotograph(null, "card")).toBe("card");
    expect(pickPhotograph(undefined, undefined)).toBeNull();
  });
});
