// Round 17, wave 9 (the owner's answer of 23 November: "Join them when the page is drawn, for every record"): wherever the
// content layer resolves a record's value for a page, a figure and the unit printed after it are joined by a non-breaking
// space, by the digest's own rule (lib/format.ts, joinUnits), so that a record kept by hand reads as a digested one. The
// stored value never changes; a value already joined is left alone; a code is left as printed, since a visitor copies a
// code as it is. First on the fixtures, one field of each kind; then on every record of content/, in both languages: no
// text a view gives a page holds a figure apart from its unit. Every value of the first part is a test value.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { LOCALES, PAGE_KEYS, type Locale } from "@/lib/content/constants";
import { createJsonSource } from "@/lib/content/sources/json";
import { createMemorySource } from "@/lib/content/sources/memory";
import { joinUnits, NBSP } from "@/lib/format";
import { contentFiles, memoryPublicFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const PRODUCT = "products/brand-a-product-1.json";
const COLLECTION = "collections/brand-a-collection-1.json";
const PICTURE = "/media/brand-a/product-1/one.webp";
const PUBLIC = memoryPublicFiles({ [PICTURE]: { size: 1, width: 800, height: 600 } });

/** The published fixtures, a breaking space before a unit in one field of each kind a product and its collection show. */
function printedWithSpaces(): Files {
  const edits: readonly (readonly [string, readonly (string | number)[], unknown])[] = [
    [PRODUCT, ["type"], { el: "Κεφαλή ντους Ø 300 mm", en: "Ø 300 mm shower head" }],
    [PRODUCT, ["summary"], { el: "Κεφαλή ντους 370x240 mm, 2 φώτα led.", en: "370x240 mm shower head, 2 led lights." }],
    [PRODUCT, ["features", 0], { el: "Συμβατή με Sigma 8 και 12 cm", en: "Compatible with Sigma 8 and 12 cm" }],
    [PRODUCT, ["keyFacts", 0, "value"], "έως 9 l/min"],
    [PRODUCT, ["finishes", 0, "name"], "Matte White / Chrome / 30 cm"],
    [PRODUCT, ["formats", 0, "format"], "5x30 cm - 2”x12”"],
    [PRODUCT, ["formats", 0, "codes", "finish-1"], "TE 50 N"],
    [PRODUCT, ["gallery", 0], { src: PICTURE, width: 800, height: 600, alt: { el: "Κεφαλή ντους Ø 300 mm σε μπάνιο", en: "Ø 300 mm shower head in a bathroom" }, rights: "cleared", rightsSource: "Test statement" }],
    [PRODUCT, ["technical", "rows", 0, "values", 0], "0,08 %"],
    [PRODUCT, ["technical", "rows", 0, "values", 1], `0,08${NBSP}%`],
    [COLLECTION, ["facts", 0], { el: "Πόρτα πάχους 23 mm", en: "Door 23 mm thick" }],
    [COLLECTION, ["thickness"], ["10 cm", 9]],
  ];
  return edits.reduce((files, [file, path, value]) => setIn(files, file, path, value), contentFiles("production"));
}

const api = () => createContentApi(createMemorySource(printedWithSpaces(), { stage: "production", publicFiles: PUBLIC }), { stage: "production" });

describe("a value resolved for a page", () => {
  it("joins a figure and the unit printed after it, in every kind of text a product shows, in both languages", async () => {
    const el = await api().getProduct("el", "brand-a-product-1");
    const en = await api().getProduct("en", "brand-a-product-1");

    expect(el?.type).toBe(`Κεφαλή ντους Ø 300${NBSP}mm`);
    expect(en?.type).toBe(`Ø 300${NBSP}mm shower head`);
    expect(el?.summary).toBe(`Κεφαλή ντους 370x240${NBSP}mm, 2 φώτα led.`);
    expect(en?.features).toEqual([`Compatible with Sigma 8 and 12${NBSP}cm`]);
    expect(el?.keyFacts[0]?.value).toBe(`έως 9${NBSP}l/min`);
    expect(el?.finishes[0]?.name).toBe(`Matte White / Chrome / 30${NBSP}cm`);
    expect(el?.formats[0]?.format).toBe(`5x30${NBSP}cm - 2”x12”`);
    expect(en?.gallery[0]?.alt).toBe(`Ø 300${NBSP}mm shower head in a bathroom`);
    expect(el?.technical?.rows[0]?.values).toEqual([`0,08${NBSP}%`, `0,08${NBSP}%`]);
  });

  it("joins them in a collection's facts and printed thicknesses, and in the cards that show them", async () => {
    const collection = await api().getCollection("el", "brand-a-collection-1");
    const card = (await api().listCollections("el")).items.find((item) => item.slug === "brand-a-collection-1");
    const product = (await api().listProducts("en")).items.find((item) => item.slug === "brand-a-product-1");

    expect(collection?.facts[0]).toBe(`Πόρτα πάχους 23${NBSP}mm`);
    expect(collection?.thickness).toEqual([`10${NBSP}cm`, `9${NBSP}mm`]);
    expect(card?.facts[0]).toBe(`Πόρτα πάχους 23${NBSP}mm`);
    expect(product?.type).toBe(`Ø 300${NBSP}mm shower head`);
  });

  it("leaves a code as printed, a value already joined as it is, and the stored record unchanged", async () => {
    const files = printedWithSpaces();
    const product = await createContentApi(createMemorySource(files, { stage: "production", publicFiles: PUBLIC }), { stage: "production" }).getProduct("el", "brand-a-product-1");

    expect(product?.formats[0]?.codes).toEqual({ "finish-1": "TE 50 N" });
    expect(product?.technical?.rows[0]?.values[1]).toBe(`0,08${NBSP}%`);
    expect((files[PRODUCT] as { keyFacts: { value: string }[] }).keyFacts[0]?.value).toBe("έως 9 l/min");
  });
});

/** Fields whose strings are no text a page draws (addresses, identifiers, states, files) or are codes, left as printed. */
const NOT_TEXT = new Set(["id", "slug", "href", "src", "swatch", "url", "website", "maps", "email", "phones", "alternates", "codes", "code", "norm", "position", "lang", "status", "category", "sub", "kind", "imageMode"]);

/** Every string of a view with where it is, apart from those under NOT_TEXT. */
function texts(value: unknown, at: string): readonly (readonly [string, string])[] {
  if (typeof value === "string") return [[at, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => texts(item, `${at}[${index}]`));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([key, item]) => (NOT_TEXT.has(key) ? [] : texts(item, `${at}.${key}`)));
  return [];
}

describe("every record of content/", () => {
  it("gives no page a figure apart from the unit printed after it, in either language", { timeout: 120_000 }, async () => {
    const content = createContentApi(createJsonSource({ contentDir: "content", publicDir: "public", stage: "review" }), { stage: "review" });
    const apart: string[] = [];
    for (const locale of LOCALES as readonly Locale[]) {
      const views: Record<string, unknown> = { site: await content.getSite(locale) };
      for (const key of PAGE_KEYS) views[`page ${key}`] = await content.getPage(locale, key);
      for (const slug of await content.listSlugs("brand")) views[`brand ${slug}`] = await content.getBrand(locale, slug);
      for (const slug of await content.listSlugs("collection")) views[`collection ${slug}`] = await content.getCollection(locale, slug);
      for (const slug of await content.listSlugs("product")) views[`product ${slug}`] = await content.getProduct(locale, slug);
      for (const slug of await content.listSlugs("showroom")) views[`showroom ${slug}`] = await content.getShowroom(locale, slug);
      views["collections"] = await content.listCollections(locale);
      views["products"] = await content.listProducts(locale, { finishes: true });
      for (const [name, view] of Object.entries(views)) {
        for (const [at, text] of texts(view, "")) if (joinUnits(text) !== text) apart.push(`${locale} ${name}${at}: ${text}`);
      }
    }
    expect(apart).toEqual([]);
  });
});
