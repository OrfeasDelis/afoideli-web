// The document titles (components/pages/page-titles.ts): the tab reads «<page name> · <company>» and Home reads the
// company alone; a page's name is the string its h1 shows, found in the same data; a title never carries the
// placeholder marker.
import { describe, expect, it } from "vitest";
import {
  alternatesMeta,
  categoryTitle,
  cleanDescription,
  cleanTitle,
  descriptionMeta,
  pageMeta,
  sanitarySubTitle,
  siteTitle,
  tileSubTitle,
  titleMeta,
} from "@/components/pages/page-titles";

describe("siteTitle", () => {
  it("gives Home the company alone and every other page «name · company»", () => {
    const title = siteTitle("Afoi Deli");
    expect(title.default).toBe("Afoi Deli");
    expect(title.template).toBe("%s · Afoi Deli");
  });

  it("takes the site record's title template once it is written, and never placeholder copy (round 17, R-30)", () => {
    expect(siteTitle("Afoi Deli", "%s | Afoi Deli, Peristeri").template).toBe("%s | Afoi Deli, Peristeri");
    expect(siteTitle("Afoi Deli", "[PLACEHOLDER] %s · Όνομα του site μετά τον τίτλο της σελίδας").template).toBe("%s · Afoi Deli");
    expect(siteTitle("Afoi Deli", "").template).toBe("%s · Afoi Deli");
    expect(siteTitle("Afoi Deli", null).template).toBe("%s · Afoi Deli");
  });

  it("keeps its own template when the record's does not place the page's name exactly once", () => {
    expect(siteTitle("Afoi Deli", "Afoi Deli").template).toBe("%s · Afoi Deli");
    expect(siteTitle("Afoi Deli", "%s · %s").template).toBe("%s · Afoi Deli");
  });
});

describe("cleanTitle", () => {
  it("returns a plain name unchanged", () => {
    expect(cleanTitle("Pierre Vive")).toBe("Pierre Vive");
  });

  it("drops the placeholder marker and keeps the rest of the name", () => {
    expect(cleanTitle("[PLACEHOLDER] Nostromo")).toBe("Nostromo");
  });

  it("gives nothing for an empty, missing or marker-only name", () => {
    expect(cleanTitle("")).toBeUndefined();
    expect(cleanTitle(null)).toBeUndefined();
    expect(cleanTitle("[PLACEHOLDER]")).toBeUndefined();
  });
});

describe("titleMeta", () => {
  it("sets the title of a named page and nothing for an unnamed one", () => {
    expect(titleMeta("Επικοινωνία")).toEqual({ title: "Επικοινωνία" });
    expect(titleMeta(undefined)).toEqual({});
  });
});

describe("the names of the pages built from the demo dataset", () => {
  // A product page's name is its view's (tests/pages/product-routing.test.tsx), for the demo products as for records.
  it("are the category names the views show, the taxonomy's (round 17)", () => {
    expect(categoryTitle("sanitary", "el")).toBe("Είδη υγιεινής");
    expect(categoryTitle("not-a-category", "el")).toBeUndefined();
  });

  it("name a sub page by its look or ware, then its category", () => {
    expect(sanitarySubTitle("washbasins", "el")).toBe("Νιπτήρες · Είδη υγιεινής");
    expect(sanitarySubTitle("nope", "el")).toBeUndefined();
    expect(tileSubTitle("terrazzo", "el")).toMatch(/ · Πλακάκια$/);
    expect(tileSubTitle("nope", "el")).toBeUndefined();
  });

  it("never contain the placeholder marker", () => {
    const names = [categoryTitle("tiles", "el"), categoryTitle("accessories", "en"), sanitarySubTitle("wc", "el"), sanitarySubTitle("baths", "el")];
    for (const name of names) expect(name).not.toContain("[PLACEHOLDER]");
  });
});

describe("the names in English (round 17)", () => {
  it("name the category and sub pages in English, the brand and collection as the manufacturer writes them", () => {
    expect(categoryTitle("sanitary", "en")).toBe("Sanitary ware");
    expect(sanitarySubTitle("washbasins", "en")).toBe("Washbasins · Sanitary ware");
    expect(tileSubTitle("terrazzo", "en")).toMatch(/ · Tiles$/);
    expect(categoryTitle("not-a-category", "en")).toBeUndefined();
  });
});

describe("a page's language versions (round 17)", () => {
  it("names the page's own address as canonical, both languages and the Greek page as x-default", () => {
    expect(alternatesMeta("/brands/kronos", "el")).toEqual({
      canonical: "/brands/kronos",
      languages: { el: "/brands/kronos", en: "/en/brands/kronos", "x-default": "/brands/kronos" },
    });
    expect(alternatesMeta("/brands/kronos", "en")).toEqual({
      canonical: "/en/brands/kronos",
      languages: { el: "/brands/kronos", en: "/en/brands/kronos", "x-default": "/brands/kronos" },
    });
  });

  it("gives Home its root and /en, and a named page its title beside its versions", () => {
    expect(alternatesMeta("/", "en")).toEqual({ canonical: "/en", languages: { el: "/", en: "/en", "x-default": "/" } });
    expect(pageMeta("Showrooms", "/showrooms", "en")).toEqual({
      title: "Showrooms",
      alternates: { canonical: "/en/showrooms", languages: { el: "/showrooms", en: "/en/showrooms", "x-default": "/showrooms" } },
    });
    expect(pageMeta("[PLACEHOLDER]", "/contact", "el")).toEqual({
      alternates: { canonical: "/contact", languages: { el: "/contact", en: "/en/contact", "x-default": "/contact" } },
    });
  });
});

describe("a page's description (round 17, R-30)", () => {
  it("keeps sourced text as it is written, trimmed", () => {
    expect(cleanDescription("  Πλακάκια πορσελανάτα για δάπεδο και τοίχο.  ")).toBe("Πλακάκια πορσελανάτα για δάπεδο και τοίχο.");
  });

  it("gives nothing for empty, missing or placeholder copy, so the page keeps the site's description", () => {
    expect(cleanDescription("")).toBeUndefined();
    expect(cleanDescription(null)).toBeUndefined();
    expect(cleanDescription(undefined)).toBeUndefined();
    expect(cleanDescription("[PLACEHOLDER] Περιγραφή του site για τις μηχανές αναζήτησης, μία πρόταση")).toBeUndefined();
    expect(cleanDescription("Λίγες λέξεις [PLACEHOLDER]")).toBeUndefined();
  });

  it("is set only when there is one", () => {
    expect(descriptionMeta("A tile for floors.")).toEqual({ description: "A tile for floors." });
    expect(descriptionMeta("[PLACEHOLDER] x")).toEqual({});
  });

  it("joins a page's title and language versions", () => {
    expect(pageMeta("Kore", "/collections/kronos-kore", "en", "A porcelain stoneware tile.")).toEqual({
      title: "Kore",
      description: "A porcelain stoneware tile.",
      alternates: {
        canonical: "/en/collections/kronos-kore",
        languages: { el: "/collections/kronos-kore", en: "/en/collections/kronos-kore", "x-default": "/collections/kronos-kore" },
      },
    });
    expect(pageMeta("Kore", "/collections/kronos-kore", "el", "[PLACEHOLDER] Σύνοψη")).not.toHaveProperty("description");
  });
});
