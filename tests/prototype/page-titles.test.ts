// The document titles (round 11, task 1): the tab reads «<page name> · <company>» and Home reads the company alone; a page's
// name is the string its h1 shows, found in the same data; a title never carries the placeholder marker.
import { describe, expect, it } from "vitest";
import {
  brandTitle,
  categoryTitle,
  cleanTitle,
  collectionTitle,
  KITCHEN_TITLE,
  modelTitle,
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
  it("are the category, brand, collection, model and kitchen names the views show", () => {
    expect(categoryTitle("sanitary")).toBe("Είδη υγιεινής");
    expect(categoryTitle("not-a-category")).toBeUndefined();
    expect(brandTitle("kronos")).toBe("Kronos");
    expect(brandTitle("nope")).toBeUndefined();
    expect(collectionTitle("pierre-vive")).toBe("Pierre Vive");
    expect(collectionTitle("nope")).toBeUndefined();
    expect(modelTitle("flow")).toBe("Flow");
    expect(modelTitle("nope")).toBeUndefined();
    expect(KITCHEN_TITLE).toMatch(/Kover/i);
  });

  it("name a sub page by its look or ware, then its category", () => {
    expect(sanitarySubTitle("washbasins")).toBe("Νιπτήρες · Είδη υγιεινής");
    expect(sanitarySubTitle("nope")).toBeUndefined();
    expect(tileSubTitle("terrazzo")).toMatch(/ · Πλακάκια$/);
    expect(tileSubTitle("nope")).toBeUndefined();
  });

  it("never contain the placeholder marker", () => {
    const names = [categoryTitle("tiles"), brandTitle("florim"), collectionTitle("kore"), modelTitle("highline"), KITCHEN_TITLE, sanitarySubTitle("wc"), sanitarySubTitle("baths")];
    for (const name of names) expect(name).not.toContain("[PLACEHOLDER]");
  });
});
