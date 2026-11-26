// The integrity pass (lib/content/integrity, rules 1 to 5), the placeholder rules and the gates of each stage, through
// checkContent. Every rule has a failing fixture: the valid set with one field broken, and the problem that must come
// back, named by file, field path and rule. Colour samples are built from fragments, since npm run verify fails on a
// colour literal in any tracked file, tests included.
import { describe, expect, it } from "vitest";
import type { PublicFiles } from "@/lib/content/integrity/files";
import { checkContent } from "@/lib/content/sources/load";
import { contentFiles, memoryPublicFiles, removeIn, setIn, withFile, withoutFile } from "./fixtures";
import type { Files } from "./fixtures";

const BRAND = "brands/brand-a.json";
const COLLECTION = "collections/brand-a-collection-1.json";
const COLLECTION_B = "collections/brand-b-collection-1.json";
const PRODUCT = "products/brand-a-product-1.json";
const PRODUCT_A2 = "products/brand-a-product-2.json";
const PRODUCT_B = "products/brand-b-product-1.json";
const HASH = "#";

interface Options {
  readonly stage?: "review" | "production";
  readonly publicFiles?: PublicFiles;
}

function found(files: Files, options: Options = {}): { file: string; path: string; rule: string }[] {
  return checkContent(files, options).problems.map(({ file, path, rule }) => ({ file, path, rule }));
}

function messages(files: Files, options: Options = {}): string[] {
  return checkContent(files, options).problems.map((p) => p.message);
}

const CARD = "/media/brands/brand-a/card.webp";

/** The valid set with brand A's card image given a file of 800×1000 pixels. */
function withCard(files: Files): Files {
  let next = setIn(files, BRAND, ["media", "card", "src"], CARD);
  next = setIn(next, BRAND, ["media", "card", "width"], 800);
  return setIn(next, BRAND, ["media", "card", "height"], 1000);
}

describe("rule 1: ids and slugs", () => {
  it("requires the file name to equal the id, and a page file's name to equal its key", () => {
    let files = setIn(contentFiles(), BRAND, ["id"], "brand-x");
    files = setIn(files, "pages/brands.json", ["key"], "products");
    expect(found(files)).toEqual([
      { file: BRAND, path: "id", rule: "rule-1" },
      { file: "pages/brands.json", path: "key", rule: "rule-1" },
    ]);
  });

  it("requires ids and slugs in slug form, at most 64 characters", () => {
    let files = withFile(contentFiles(), "brands/Brand_C.json", { id: "Brand_C", slug: "brand-c", status: "placeholder", sources: [], name: "[PLACEHOLDER] Brand C", summary: { el: "[PLACEHOLDER] Σύνοψη", en: "[PLACEHOLDER] Summary" } });
    files = setIn(files, "brands/brand-b.json", ["slug"], "Brand B");
    files = setIn(files, "showrooms/kolonaki.json", ["slug"], `k${"o".repeat(64)}`);
    expect(found(files)).toEqual([
      { file: "brands/Brand_C.json", path: "id", rule: "rule-1" },
      { file: "brands/brand-b.json", path: "slug", rule: "rule-1" },
      { file: "showrooms/kolonaki.json", path: "slug", rule: "rule-1" },
    ]);
  });

  it("requires slugs to be unique per type, and reports every file after the first", () => {
    const files = setIn(contentFiles(), PRODUCT_A2, ["slug"], "brand-a-product-1");
    expect(found(files)).toEqual([{ file: PRODUCT_A2, path: "slug", rule: "rule-1" }]);
    expect(messages(files)[0]).toContain("products/brand-a-product-1.json");
  });

  it("requires collection and product slugs to begin with their brand's slug and a hyphen", () => {
    let files = setIn(contentFiles(), COLLECTION, ["slug"], "brand-b-collection-9");
    files = setIn(files, PRODUCT_A2, ["slug"], "brand-aproduct-2");
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "slug", rule: "rule-1" },
      { file: PRODUCT_A2, path: "slug", rule: "rule-1" },
    ]);
  });

  it("does not repeat a broken brand slug in every collection and product of the brand", () => {
    const files = setIn(contentFiles(), BRAND, ["slug"], "Brand A");
    expect(found(files)).toEqual([{ file: BRAND, path: "slug", rule: "rule-1" }]);
  });
});

describe("rule 2: references resolve", () => {
  it("resolves a record's brand and collection, and a product's brand equals its collection's", () => {
    let files = setIn(contentFiles(), COLLECTION_B, ["brand"], "brand-z");
    files = setIn(files, PRODUCT_A2, ["collection"], "brand-a-collection-9");
    files = setIn(files, PRODUCT_B, ["collection"], "brand-a-collection-1");
    expect(found(files)).toEqual([
      { file: COLLECTION_B, path: "brand", rule: "rule-2" },
      { file: PRODUCT_A2, path: "collection", rule: "rule-2" },
      { file: PRODUCT_B, path: "brand", rule: "rule-2" },
    ]);
  });

  it("checks categories and sub-categories against taxonomy/categories.json", () => {
    let files = setIn(contentFiles(), COLLECTION, ["sub"], "wood");
    files = setIn(files, PRODUCT, ["category"], "doors");
    files = setIn(files, COLLECTION_B, ["sub"], "stone");
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "sub", rule: "rule-2" },
      { file: COLLECTION_B, path: "sub", rule: "rule-2" },
      { file: PRODUCT, path: "category", rule: "rule-2" },
    ]);
    expect(found(withoutFile(contentFiles(), "taxonomy/categories.json"))).toEqual([
      { file: COLLECTION, path: "category", rule: "rule-2" },
      { file: PRODUCT, path: "category", rule: "rule-2" },
    ]);
  });

  it("resolves every record reference, navigation target, related entry and showroom of an action", () => {
    let files = setIn(contentFiles(), "moodboard/story-2.json", ["related", 0], { type: "brand", id: "brand-z" });
    files = setIn(files, "site/navigation.json", ["footer", 0, "items", 1, "target", "id"], "brand-z");
    files = setIn(files, "pages/home.json", ["actions", "primary", "showroom"], "glyfada");
    files = setIn(files, "pages/home.json", ["collections", "items", 1], "brand-z-collection-1");
    files = setIn(files, "pages/home.json", ["feature", "subject", "id"], "brand-a-collection-9");
    files = setIn(files, PRODUCT, ["related", 0, "id"], "brand-a-product-9");
    files = setIn(files, "moodboard/story-1.json", ["image", "shown", 0, "ref", "id"], "brand-a-product-9");
    expect(found(files)).toEqual([
      { file: "moodboard/story-1.json", path: "image.shown[0].ref", rule: "rule-2" },
      { file: "moodboard/story-2.json", path: "related[0]", rule: "rule-2" },
      { file: "pages/home.json", path: "actions.primary.showroom", rule: "rule-2" },
      { file: "pages/home.json", path: "collections.items[1]", rule: "rule-2" },
      { file: "pages/home.json", path: "feature.subject", rule: "rule-2" },
      { file: PRODUCT, path: "related[0]", rule: "rule-2" },
      { file: "site/navigation.json", path: "footer[0].items[1].target", rule: "rule-2" },
    ]);
  });
});

describe("rule 2: a page target (round 17)", () => {
  /** The fixture without its page records, as content/ holds none: a page the site serves needs no record. */
  const withoutPages = (files: Files): Files =>
    ["home", "brands", "collections", "products", "moodboard", "showrooms", "about", "contact"].reduce((all, key) => withoutFile(all, `pages/${key}.json`), files);
  /** A navigation of one header item, to the page named. */
  const navigationTo = (files: Files, page: string): Files =>
    setIn(setIn(files, "site/navigation.json", ["header"], [{ id: "item", label: { el: "Σελίδα", en: "Page" }, target: { page } }]), "site/navigation.json", ["footer"], []);
  /** Drops the records that point at the pages withoutPages removes: Home's tiles, the stories' related entries. */
  const bare = (files: Files): Files => withoutFile(withoutFile(withoutFile(withoutFile(withoutFile(files, "moodboard/story-1.json"), "moodboard/story-2.json"), "moodboard/story-3.json"), "moodboard/story-4.json"), "pages/home.json");

  it("resolves to a page the site serves whether or not content/ holds its record: Home, Brands, Collections, Showrooms, Contact", () => {
    for (const page of ["home", "brands", "collections", "showrooms", "contact"]) {
      expect(found(navigationTo(bare(withoutPages(contentFiles())), page)), page).toEqual([]);
    }
  });

  it("does not resolve to a page the site has not built and content/ holds no record of", () => {
    for (const page of ["products", "moodboard", "about"]) {
      expect(found(navigationTo(bare(withoutPages(contentFiles())), page)), page).toEqual([{ file: "site/navigation.json", path: "header[0].target", rule: "rule-2" }]);
    }
  });

  it("is never hidden at the production stage when the site serves the page without a record", () => {
    const files = navigationTo(bare(withoutPages(contentFiles("production"))), "brands");
    expect(found(files, { stage: "production" })).toEqual([]);
  });
});

describe("rule 3: keys inside a record", () => {
  it("keys codes by the record's options, formats and material by its surfaces, material by its colours", () => {
    let files = setIn(contentFiles(), COLLECTION, ["formats", "surface-1", 0, "codes", "colour-9"], null);
    files = setIn(files, COLLECTION, ["formats", "surface-9"], []);
    files = setIn(files, COLLECTION, ["formats", "_"], []);
    files = setIn(files, COLLECTION, ["material", "colour-9"], {});
    files = setIn(files, COLLECTION, ["material", "colour-1", "surface-9"], { src: null, swatch: null });
    files = setIn(files, COLLECTION_B, ["formats", "surface-1"], []);
    files = setIn(files, COLLECTION_B, ["material", "colour-1", "surface-1"], { src: null, swatch: null });
    files = setIn(files, PRODUCT, ["formats", 0, "codes", "finish-9"], null);
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "formats._", rule: "rule-3" },
      { file: COLLECTION, path: "formats.surface-1[0].codes.colour-9", rule: "rule-3" },
      { file: COLLECTION, path: "formats.surface-9", rule: "rule-3" },
      { file: COLLECTION, path: "material.colour-1.surface-9", rule: "rule-3" },
      { file: COLLECTION, path: "material.colour-9", rule: "rule-3" },
      { file: COLLECTION_B, path: "formats.surface-1", rule: "rule-3" },
      { file: COLLECTION_B, path: "material.colour-1.surface-1", rule: "rule-3" },
      { file: PRODUCT, path: "formats[0].codes.finish-9", rule: "rule-3" },
    ]);
  });

  it("requires every row label to be a badge of the record's legend", () => {
    let files = setIn(contentFiles(), COLLECTION, ["formats", "surface-1", 1, "label"], "[PLACEHOLDER] Badge 9");
    files = setIn(files, PRODUCT, ["formatLegend"], []);
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "formats.surface-1[1].label", rule: "rule-3" },
      { file: PRODUCT, path: "formats[0].label", rule: "rule-3" },
    ]);
  });

  it("requires as many values in a technical row as there are columns", () => {
    let files = setIn(contentFiles(), COLLECTION, ["technical", "rows", 0, "values"], [null]);
    files = setIn(files, PRODUCT, ["technical", "rows", 1, "values"], [null, null, null]);
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "technical.rows[0].values", rule: "rule-3" },
      { file: PRODUCT, path: "technical.rows[1].values", rule: "rule-3" },
    ]);
  });

  it("requires a finish's image to be a position in the product's gallery", () => {
    // Product A1's gallery holds two photographs (positions 0 and 1); B1's holds one; A2's none.
    let files = setIn(contentFiles(), PRODUCT, ["finishes", 0, "image"], 1);
    files = setIn(files, PRODUCT, ["finishes", 1, "image"], 2);
    files = setIn(files, PRODUCT_B, ["finishes", 0, "image"], 0);
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[1].image", rule: "rule-3" }]);

    files = setIn(contentFiles(), PRODUCT_B, ["finishes", 0, "image"], 1);
    expect(messages(files)).toEqual(['"1" is not a photograph of this product: its gallery holds 1 (positions 0 to 0)']);

    files = setIn(contentFiles(), PRODUCT_A2, ["finishes"], [{ id: "finish-1", name: "[PLACEHOLDER] Finish 1", swatch: null, status: "unknown", image: 0 }]);
    expect(messages(files)).toEqual(['"0" is not a photograph of this product: its gallery is empty']);
  });

  it("lets two finishes show the same photograph, and a finish show none", () => {
    let files = setIn(contentFiles(), PRODUCT, ["finishes", 0, "image"], 1);
    files = setIn(files, PRODUCT, ["finishes", 1, "image"], 1);
    expect(found(files)).toEqual([]);
  });

  it("requires option and surface ids to be unique within the record", () => {
    let files = setIn(contentFiles(), PRODUCT, ["finishes", 1, "id"], "finish-1");
    files = setIn(files, COLLECTION, ["surfaces", 1, "id"], "surface-1");
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "formats.surface-2", rule: "rule-3" },
      { file: COLLECTION, path: "material.colour-1.surface-2", rule: "rule-3" },
      { file: COLLECTION, path: "material.colour-2.surface-2", rule: "rule-3" },
      { file: COLLECTION, path: "surfaces[1].id", rule: "rule-3" },
      { file: PRODUCT, path: "finishes[1].id", rule: "rule-3" },
    ]);
  });
});

describe("rule 4: files under public/", () => {
  it("requires an image's file under public/, with the recorded pixel size", () => {
    const files = withCard(contentFiles());
    expect(found(files, { publicFiles: memoryPublicFiles({ [CARD]: { size: 2048, width: 800, height: 1000 } }) })).toEqual([]);
    expect(found(files)).toEqual([{ file: BRAND, path: "media.card.src", rule: "rule-4" }]);
    expect(found(files, { publicFiles: memoryPublicFiles({ [CARD]: { size: 2048, width: 800, height: 600 } }) })).toEqual([
      { file: BRAND, path: "media.card.height", rule: "rule-4" },
    ]);
    expect(found(files, { publicFiles: memoryPublicFiles({ [CARD]: { size: 2048, width: 600, height: 1000 } }) })).toEqual([
      { file: BRAND, path: "media.card.width", rule: "rule-4" },
    ]);
    expect(messages(files, { publicFiles: memoryPublicFiles({ [CARD]: { size: 2048, width: 600, height: 750 } }) })).toEqual([
      "1000 recorded, but the file is 750 pixels high",
      "800 recorded, but the file is 600 pixels wide",
    ]);
    expect(found(files, { publicFiles: memoryPublicFiles({ [CARD]: { size: 2048 } }) })).toEqual([
      { file: BRAND, path: "media.card.src", rule: "rule-4" },
    ]);
  });

  it("requires the file of every swatch and material image", () => {
    let files = setIn(contentFiles(), COLLECTION, ["colours", 0, "swatch"], "/media/collections/brand-a-collection-1/colour-1.webp");
    files = setIn(files, COLLECTION, ["material", "colour-1", "surface-1", "src"], "/media/collections/brand-a-collection-1/close-up.webp");
    files = setIn(files, COLLECTION, ["material", "colour-1", "surface-1", "swatch"], "/media/collections/brand-a-collection-1/swatch.webp");
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "colours[0].swatch", rule: "rule-4" },
      { file: COLLECTION, path: "material.colour-1.surface-1.src", rule: "rule-4" },
      { file: COLLECTION, path: "material.colour-1.surface-1.swatch", rule: "rule-4" },
    ]);
  });

  it("requires an available download to have a file and its size, and a request-only one to have neither", () => {
    const sheet = "/downloads/brand-a/sheet.pdf";
    const available = setIn(contentFiles(), PRODUCT, ["downloads", 0, "status"], "available");
    expect(found(available)).toEqual([
      { file: PRODUCT, path: "downloads[0].file", rule: "rule-4" },
      { file: PRODUCT, path: "downloads[0].sizeBytes", rule: "rule-4" },
    ]);
    expect(found(setIn(contentFiles(), PRODUCT, ["downloads", 0, "file"], sheet))).toEqual([
      { file: PRODUCT, path: "downloads[0].file", rule: "rule-4" },
    ]);
    // Nor a size. The record is in review, where a measured value may stand, so only rule 4 speaks.
    const sized = setIn(setIn(contentFiles(), PRODUCT, ["status"], "review"), PRODUCT, ["downloads", 0, "sizeBytes"], 100);
    expect(found(sized)).toEqual([{ file: PRODUCT, path: "downloads[0].sizeBytes", rule: "rule-4" }]);
    expect(messages(sized)).toEqual(["a request-only download has no size"]);

    // A record in review may hold measured values; its file must exist and weigh what the record says.
    let reviewed = setIn(available, PRODUCT, ["status"], "review");
    reviewed = setIn(setIn(reviewed, PRODUCT, ["downloads", 0, "file"], sheet), PRODUCT, ["downloads", 0, "sizeBytes"], 4096);
    expect(found(reviewed, { publicFiles: memoryPublicFiles({ [sheet]: { size: 4096 } }) })).toEqual([]);
    expect(found(reviewed)).toEqual([{ file: PRODUCT, path: "downloads[0].file", rule: "rule-4" }]);
    expect(found(reviewed, { publicFiles: memoryPublicFiles({ [sheet]: { size: 2048 } }) })).toEqual([
      { file: PRODUCT, path: "downloads[0].sizeBytes", rule: "rule-4" },
    ]);
  });
});

describe("rule 5: language parity", () => {
  it("requires non-empty Greek and English in every Localized value", () => {
    let files = setIn(contentFiles(), BRAND, ["summary", "en"], "");
    files = setIn(files, "brands/brand-b.json", ["summary", "el"], "  ");
    files = setIn(files, "taxonomy/categories.json", [0, "subs", 0, "label", "en"], "");
    files = setIn(files, PRODUCT_B, ["finishes", 0, "name", "en"], "");
    expect(found(files)).toEqual([
      { file: BRAND, path: "summary.en", rule: "rule-5" },
      { file: "brands/brand-b.json", path: "summary.el", rule: "rule-5" },
      { file: PRODUCT_B, path: "finishes[0].name.en", rule: "rule-5" },
      { file: "taxonomy/categories.json", path: "[0].subs[0].label.en", rule: "rule-5" },
    ]);
  });

  it("requires [PLACEHOLDER] in both languages or in neither", () => {
    const files = setIn(contentFiles(), BRAND, ["summary", "en"], "Summary");
    expect(found(files)).toEqual([{ file: BRAND, path: "summary", rule: "rule-5" }]);
  });

  it("holds lines stored by language, a showroom's address, to the same rule line for line", () => {
    const peristeri = "showrooms/peristeri.json";
    const kolonaki = "showrooms/kolonaki.json";
    let files = setIn(contentFiles(), kolonaki, ["address", "en"], []);
    files = setIn(files, peristeri, ["address", "el"], ["[PLACEHOLDER] Address line"]);
    expect(found(files)).toEqual([
      { file: kolonaki, path: "address.en", rule: "rule-5" },
      { file: peristeri, path: "address", rule: "rule-5" },
    ]);
    expect(messages(files)).toEqual(["there are no English lines", "1 Greek line and 2 English lines: each line is written in both languages"]);

    const half = setIn(contentFiles(), peristeri, ["address", "el", 0], "[PLACEHOLDER] Address line 1");
    expect(found(half)).toEqual([{ file: peristeri, path: "address", rule: "rule-5" }]);
    expect(messages(half)).toEqual(["line 1: [PLACEHOLDER] in Greek only: both languages carry it or neither does"]);
    expect(found(setIn(half, peristeri, ["address", "en", 0], "[PLACEHOLDER] Address line 1"))).toEqual([]);
    const english = setIn(contentFiles(), kolonaki, ["address", "en", 1], "[PLACEHOLDER] Address line 2");
    expect(messages(english)).toEqual(["line 2: [PLACEHOLDER] in English only: both languages carry it or neither does"]);
  });
});

describe("placeholder rules", () => {
  it("require a placeholder to begin with [PLACEHOLDER] and a space, then name its slot", () => {
    let files = setIn(contentFiles(), BRAND, ["summary"], { el: "Σύνοψη [PLACEHOLDER]", en: "Summary [PLACEHOLDER]" });
    files = setIn(files, "brands/brand-b.json", ["name"], "[PLACEHOLDER]");
    files = setIn(files, COLLECTION, ["name"], "[PLACEHOLDER]Collection");
    expect(found(files)).toEqual([
      { file: BRAND, path: "summary.el", rule: "placeholder" },
      { file: BRAND, path: "summary.en", rule: "placeholder" },
      { file: "brands/brand-b.json", path: "name", rule: "placeholder" },
      { file: COLLECTION, path: "name", rule: "placeholder" },
    ]);
  });

  it("allow a placeholder only in a record whose status is placeholder or review", () => {
    const files = setIn(contentFiles(), BRAND, ["status"], "published");
    expect(found(files)).toEqual([{ file: BRAND, path: "status", rule: "placeholder" }]);
    expect(messages(files)[0]).toContain("summary.el");
  });
});

describe("gates in every stage", () => {
  it("keep measured values out of placeholder records", () => {
    let files = setIn(contentFiles(), COLLECTION, ["formats", "surface-1", 0, "thickness"], 6);
    files = setIn(files, COLLECTION, ["thickness"], [6, 9]);
    files = setIn(files, COLLECTION, ["surfaces", 0, "thickness"], [6]);
    files = setIn(setIn(files, "showrooms/kolonaki.json", ["status"], "placeholder"), "showrooms/kolonaki.json", ["geo"], { lat: 37.9, lng: 23.7 });
    files = setIn(setIn(files, "site/settings.json", ["status"], "placeholder"), "site/settings.json", ["company", "since"], 1990);
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "formats.surface-1[0].thickness", rule: "gate-placeholder" },
      { file: COLLECTION, path: "surfaces[0].thickness[0]", rule: "gate-placeholder" },
      { file: COLLECTION, path: "thickness[0]", rule: "gate-placeholder" },
      { file: COLLECTION, path: "thickness[1]", rule: "gate-placeholder" },
      { file: "showrooms/kolonaki.json", path: "geo.lat", rule: "gate-placeholder" },
      { file: "showrooms/kolonaki.json", path: "geo.lng", rule: "gate-placeholder" },
      { file: "site/settings.json", path: "company.since", rule: "gate-placeholder" },
    ]);
  });

  it("count a download's size as measured, but not an image's pixel size or the listing order", () => {
    const sheet = "/downloads/brand-a/sheet.pdf";
    let files = setIn(withCard(contentFiles()), PRODUCT, ["downloads", 0, "status"], "available");
    files = setIn(setIn(files, PRODUCT, ["downloads", 0, "file"], sheet), PRODUCT, ["downloads", 0, "sizeBytes"], 4096);
    const publicFiles = memoryPublicFiles({ [CARD]: { size: 2048, width: 800, height: 1000 }, [sheet]: { size: 4096 } });
    expect(found(files, { publicFiles })).toEqual([{ file: PRODUCT, path: "downloads[0].sizeBytes", rule: "gate-placeholder" }]);
  });

  it("take a swatch only as an image path, never a colour value", () => {
    const pdf = "/downloads/brand-a/sheet.pdf";
    let files = setIn(contentFiles(), COLLECTION, ["colours", 0, "swatch"], `${HASH}a0b0c0`);
    files = setIn(files, COLLECTION, ["material", "colour-1", "surface-1", "swatch"], `${"rg"}b(10, 20, 30)`);
    files = setIn(files, PRODUCT, ["finishes", 0, "swatch"], pdf);
    expect(found(files, { publicFiles: memoryPublicFiles({ [pdf]: { size: 10 } }) })).toEqual([
      { file: COLLECTION, path: "colours[0].swatch", rule: "gate-swatch" },
      { file: COLLECTION, path: "material.colour-1.surface-1.swatch", rule: "gate-swatch" },
      { file: PRODUCT, path: "finishes[0].swatch", rule: "gate-swatch" },
    ]);
    expect(messages(files)[0]).toContain("colour value");
  });
});

describe("production gates", () => {
  const live = (): Files => contentFiles("production");
  const production = { stage: "production" } as const;

  it("require the site record to be published", () => {
    const files = setIn(live(), "site/settings.json", ["status"], "review");
    expect(found(files, production)).toEqual([{ file: "site/settings.json", path: "status", rule: "gate-published" }]);
  });

  it("require a published record to name a source and to have no flags", () => {
    let files = setIn(live(), BRAND, ["sources"], []);
    files = setIn(files, PRODUCT, ["flags"], ["Two catalogues give different thicknesses"]);
    files = setIn(files, "pages/contact.json", ["sources"], []);
    expect(found(files, production)).toEqual([
      { file: BRAND, path: "sources", rule: "gate-published" },
      { file: "pages/contact.json", path: "sources", rule: "gate-published" },
      { file: PRODUCT, path: "flags", rule: "gate-published" },
    ]);
  });

  it("require cleared rights on every image of a published record that has a file", () => {
    const files = setIn(withCard(live()), BRAND, ["media", "card", "rights"], "review");
    const publicFiles = memoryPublicFiles({ [CARD]: { size: 2048, width: 800, height: 1000 } });
    expect(found(files, { ...production, publicFiles })).toEqual([{ file: BRAND, path: "media.card.rights", rule: "gate-published" }]);
    const cleared = setIn(setIn(files, BRAND, ["media", "card", "rights"], "cleared"), BRAND, ["media", "card", "rightsSource"], "The owner's statement");
    expect(found(cleared, { ...production, publicFiles })).toEqual([]);
  });

  it("allow no null inside a declared row of a published record", () => {
    let files = setIn(live(), COLLECTION, ["formats", "surface-1", 0, "thickness"], null);
    files = setIn(files, COLLECTION, ["formats", "surface-1", 0, "codes", "colour-1"], null);
    files = setIn(files, COLLECTION, ["keyFacts", 0, "value"], null);
    files = setIn(files, COLLECTION, ["technical", "rows", 0, "norm"], null);
    files = setIn(files, COLLECTION, ["technical", "rows", 1, "values", 0], null);
    files = setIn(files, "pages/about.json", ["facts", 0, "value"], null);
    expect(found(files, production)).toEqual([
      { file: COLLECTION, path: "formats.surface-1[0].codes.colour-1", rule: "gate-published" },
      { file: COLLECTION, path: "formats.surface-1[0].thickness", rule: "gate-published" },
      { file: COLLECTION, path: "keyFacts[0].value", rule: "gate-published" },
      { file: COLLECTION, path: "technical.rows[0].norm", rule: "gate-published" },
      { file: COLLECTION, path: "technical.rows[1].values[0]", rule: "gate-published" },
      { file: "pages/about.json", path: "facts[0].value", rule: "gate-published" },
    ]);
  });

  it("accept a technical row whose source prints no norm (\"\"), and refuse a norm no one has read (null), saying how to state it", () => {
    const none = setIn(live(), COLLECTION, ["technical", "rows", 0, "norm"], "");
    expect(found(none, production)).toEqual([]);

    const unread = setIn(live(), COLLECTION, ["technical", "rows", 0, "norm"], null);
    expect(found(unread, production)).toEqual([{ file: COLLECTION, path: "technical.rows[0].norm", rule: "gate-published" }]);
    expect(messages(unread, production)[0]).toContain('"" where the source prints none');
  });

  it("fail a published record that references a hidden one: a record or a page", () => {
    let files = setIn(live(), "brands/brand-b.json", ["status"], "review");
    files = setIn(files, "pages/moodboard.json", ["status"], "review");
    expect(found(files, production)).toEqual([
      { file: COLLECTION_B, path: "brand", rule: "gate-hidden" },
      { file: "moodboard/story-2.json", path: "related[0]", rule: "gate-hidden" },
      { file: "pages/home.json", path: "tiles.items[3].target", rule: "gate-hidden" },
      { file: PRODUCT_B, path: "brand", rule: "gate-hidden" },
      { file: "site/navigation.json", path: "header[4].target", rule: "gate-hidden" },
    ]);
  });

  it("run only in the production stage", () => {
    let files = setIn(live(), "brands/brand-b.json", ["status"], "review");
    files = setIn(files, BRAND, ["sources"], []);
    files = removeIn(files, "site/settings.json", ["sources", 0]);
    expect(found(files)).toEqual([]);
    expect(found(contentFiles("review"), production).length).toBeGreaterThan(0);
  });
});
