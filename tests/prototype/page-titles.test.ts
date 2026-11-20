// The document titles (round 11, task 1): the tab reads «<page name> · <company>» and Home reads the company alone; a page's
// name is the string its h1 shows, found in the same data; a title never carries the placeholder marker.
import { describe, expect, it } from "vitest";
import {
  alternatesMeta,
  brandTitle,
  categoryTitle,
  cleanTitle,
  collectionTitle,
  KITCHEN_TITLE,
  pageMeta,
  sanitarySubTitle,
  siteTitle,
  tileSubTitle,
  titleMeta,
} from "@/components/prototype/page-titles";

describe("siteTitle", () => {
  it("gives Home the company alone and every other page «name · company»", () => {
    const title = siteTitle("Afoi Deli");
    expect(title.default).toBe("Afoi Deli");
    expect(title.template).toBe("%s · Afoi Deli");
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
  // A product page's name is its view's (tests/prototype/product-routing.test.tsx), for the demo products as for records.
  it("are the category, brand, collection and kitchen names the views show", () => {
    expect(categoryTitle("sanitary", "el")).toBe("Είδη υγιεινής");
    expect(categoryTitle("not-a-category", "el")).toBeUndefined();
    expect(brandTitle("kronos")).toBe("Kronos");
    expect(brandTitle("nope")).toBeUndefined();
    expect(collectionTitle("pierre-vive")).toBe("Pierre Vive");
    expect(collectionTitle("nope")).toBeUndefined();
    expect(KITCHEN_TITLE).toMatch(/Kover/i);
  });

  it("name a sub page by its look or ware, then its category", () => {
    expect(sanitarySubTitle("washbasins", "el")).toBe("Νιπτήρες · Είδη υγιεινής");
    expect(sanitarySubTitle("nope", "el")).toBeUndefined();
    expect(tileSubTitle("terrazzo", "el")).toMatch(/ · Πλακάκια$/);
    expect(tileSubTitle("nope", "el")).toBeUndefined();
  });

  it("never contain the placeholder marker", () => {
    const names = [categoryTitle("tiles", "el"), brandTitle("florim"), collectionTitle("kore"), KITCHEN_TITLE, sanitarySubTitle("wc", "el"), sanitarySubTitle("baths", "el")];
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
