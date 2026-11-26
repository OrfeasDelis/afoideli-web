// The addresses of the site's own pages (categories, spaces and the like) in both languages: components/pages/nav.ts
// builds every link of those pages for the page's language, Greek at the root and English under /en, with
// lib/content/routes.ts. A link inside an English page stays in English; a page the site has not built is the shared
// «not built» address (/soon) in the same language, which every link list leaves out.
import { describe, expect, it } from "vitest";
import { compositionHref } from "@/components/pages/compositions";
import { brandHref, collectionHref, modelHref, searchHref } from "@/components/pages/demo-addresses";
import {
  categoryHref,
  collectionPageHref,
  isSoon,
  pageHref,
  sanitarySubHref,
  showroomHref,
  spaceHref,
  subCategoryHref,
  tileSubHref,
} from "@/components/pages/nav";

describe("the prototype's pages", () => {
  it("are Greek at the root and English under /en, a hash or query kept", () => {
    expect(pageHref("home", "el")).toBe("/");
    expect(pageHref("home", "en")).toBe("/en");
    expect(pageHref("contact", "en")).toBe("/en/contact");
    expect(pageHref("enquiry", "el")).toBe("/contact#enquiry");
    expect(pageHref("enquiry", "en")).toBe("/en/contact#enquiry");
    expect(pageHref("categories", "en")).toBe("/en#categories");
  });

  it("know the shared «not built» page in either language", () => {
    expect(pageHref("soon", "en")).toBe("/en/soon");
    expect(isSoon("/soon")).toBe(true);
    expect(isSoon("/en/soon")).toBe(true);
    expect(isSoon("/en/brands")).toBe(false);
  });
});

describe("a record's or a listing's address", () => {
  it("follows the page's language", () => {
    expect(categoryHref("tiles", "en")).toBe("/en/categories/tiles");
    expect(categoryHref("mirrors", "el")).toBe("/categories/mirrors");
    expect(tileSubHref("terrazzo", "en")).toBe("/en/categories/tiles/terrazzo");
    expect(sanitarySubHref("wc", "en")).toBe("/en/categories/sanitary/wc");
    expect(subCategoryHref("sanitary", "baths", "en")).toBe("/en/categories/sanitary/baths");
    expect(spaceHref("floors-walls", "en")).toBe("/en/spaces/floors-walls");
    expect(showroomHref("kolonaki", "en")).toBe("/en/showrooms/kolonaki");
    expect(brandHref("kronos", "en")).toBe("/en/brands/kronos");
    // A record brand's page is the record's (components/pages/brands.ts, linkedBrands); the demo's links know only its
    // own two.
    expect(brandHref("zucchetti", "el")).toBe("/soon");
    expect(modelHref("flow", "en")).toBe("/en/products/flow");
    // Pierre Vive and SensiTerre are their makers' records: the demo's address leads there.
    expect(collectionHref("pierre-vive", "en")).toBe("/en/collections/kronos-pierre-vive");
    expect(collectionHref("sensiterre", "el")).toBe("/collections/florim-sensiterre");
    expect(collectionPageHref("fantini-nostromo", "en")).toBe("/en/collections/fantini-nostromo");
    expect(compositionHref("scavolini-poetica", "scavolini-poetica-1", "en")).toBe("/en/collections/scavolini-poetica#scavolini-poetica-1");
  });

  it("leads a demo collection that is a record now to the record's page, in the page's language", () => {
    expect(collectionHref("kore", "en")).toBe("/en/collections/kronos-kore");
    expect(collectionHref("giant", "en")).toBe("/en/collections/kronos-giant");
  });

  it("is the shared page, in the same language, where the prototype has none", () => {
    expect(brandHref("inda", "en")).toBe("/en/soon");
    expect(categoryHref("nowhere", "en")).toBe("/en/soon");
    expect(subCategoryHref("taps", "fantini", "en")).toBe("/en/soon");
    expect(modelHref("nowhere", "el")).toBe("/soon");
  });
});

describe("a search result's page", () => {
  it("is in the page's language, and none for a name the prototype has no page for", () => {
    // The records give Pierre Vive and SensiTerre their search entries; the demo dataset gives them none.
    expect(searchHref("Pierre Vive", "en")).toBeUndefined();
    expect(searchHref("Kore", "en")).toBe("/en/collections/kronos-kore");
    expect(searchHref("Florim", "en")).toBe("/en/brands/florim");
    // Kover Kitchen Outdoor, the demo's kitchen programme, is retired: no result leads to it.
    expect(searchHref("Kover Kitchen Outdoor", "el")).toBeUndefined();
    expect(searchHref("Nowhere", "en")).toBeUndefined();
  });
});
