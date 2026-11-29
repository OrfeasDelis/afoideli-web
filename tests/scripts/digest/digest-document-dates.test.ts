// The day a collected document was retrieved (scripts/lib/digest): a document of collected.json, the collection's or a
// product's, may carry its own `retrieved`, the day its file was downloaded and read, and every source the digest writes
// for it takes that day before its product's and the collection's: the collection's document (beside the collection or
// in the brand folder) with the pages its facts and its technical table cite, the document of the printed finishes, and
// the sheet a product's own table cites. A document without one is dated as before, and a day of another form is
// refused, naming the file and the field. The brand record keeps its brand file's dates, since each of the brand file's
// sources carries its own day there (brand.ts); the owner's confirmation of a code is dated by the confirmation, in its
// label. Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
/** The day the files were downloaded, after the collection's pages were read (2026-11-15) and a product's (2026-11-22). */
const DOWNLOADED = "2026-11-29";

const family = (collected: unknown, site: unknown = FAMILY_SIDECAR, documentTexts: Readonly<Record<string, string>> = {}) =>
  digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER, documentTexts));
const tile = (collected: unknown, site: unknown = TILE_SIDECAR) => digestCollection(input(collected, site));

type Loose = Record<string, unknown>;
const collectionOf = (copy: unknown): Loose => (copy as { collection: Loose }).collection;
const documentsOf = (copy: unknown): Loose[] => collectionOf(copy).documents as Loose[];
const productOf = (copy: unknown, at = 0): Loose => (copy as { products: Loose[] }).products[at] as Loose;
const sheetOf = (copy: unknown): Loose => (productOf(copy).documents as Loose[])[0] as Loose;

describe("a collection's document with a day of its own", () => {
  const collected = edited(FAMILY_COLLECTED, (copy) => {
    documentsOf(copy)[0]!.retrieved = DOWNLOADED;
    documentsOf(copy).push({ file: "documents/rivo-leaflet.pdf", url: null, title: "Leaflet", kind: "leaflet", pages: 2, textFile: null });
  });

  it("dates its source by that day; a document without one, and the web page, keep the collection's", () => {
    const { collection } = family(collected);

    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(collection.sources).toEqual([
      { label: "Tap Test, Catalogue, catalogue (PDF)", file: `${FOLDER}/documents/rivo-catalogue.pdf`, url: "https://www.example.org/rivo.pdf", retrieved: DOWNLOADED },
      { label: "Tap Test, Leaflet, leaflet (PDF)", file: `${FOLDER}/documents/rivo-leaflet.pdf`, retrieved: "2026-11-15" },
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo", retrieved: "2026-11-15" },
    ]);
  });

  it("gives that day to a product with no page of its own, which takes the collection's sources", () => {
    const pageless = edited(collected, (copy) => {
      productOf(copy, 1).pageUrl = null;
    });
    const { collection, products } = family(pageless);
    const [mixer, spout] = products;

    expect(spout?.sources).toEqual(collection.sources);
    expect(mixer?.sources).toEqual([{ label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" }]);
  });
});

describe("a document the brand folder holds, read on pages the facts and a technical table cite", () => {
  const TABLE = edited(TILE_COLLECTED, (copy) => {
    collectionOf(copy).technical = [{ label: "Water absorption", norm: "ISO 10545-3", value: "0,1%", sourceUrl: "Journal.pdf#page=6" }];
  });
  const SHOWS_TABLE = edited(TILE_SIDECAR, (copy) => {
    Object.assign(copy, { technical: { source: { el: "Test Journal, σελίδα 6", en: "Test Journal, page 6" }, columns: [{ heading: "8 mm", value: "value" }] } });
    Object.assign(copy.glossary, { "Water absorption": "Απορρόφηση νερού" });
  });
  const dated = edited(TABLE, (copy) => {
    documentsOf(copy)[0]!.retrieved = DOWNLOADED;
  });

  it("dates the collection's source of it by its own day, with every page read", () => {
    const { collection } = tile(dated, SHOWS_TABLE);

    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(collection.sources).toEqual([
      { label: "Brand Test Ceramiche, Test Journal (2026), journal (PDF)", file: "scraping/BRAND-TEST/ONE/documents/Journal.pdf", page: "PDF pages 2, 3, 4, 5, 6", retrieved: DOWNLOADED },
    ]);
    expect(tile(TABLE, SHOWS_TABLE).collection.sources[0]?.retrieved).toBe("2026-11-15");
  });

  it("leaves the brand record dated by its brand file, whose undated source takes the collection's day as before", () => {
    const { brand } = tile(dated, SHOWS_TABLE);

    expect(brand).toEqual(tile(TABLE, SHOWS_TABLE).brand);
    expect(brand.sources).toEqual([{ label: "Brand Test, Test Journal (2026), back cover", file: "scraping/BRAND-TEST/ONE/documents/Journal.pdf", page: "PDF page 12", retrieved: "2026-11-15" }]);
  });
});

describe("the document of the printed finishes, a product's sheet", () => {
  const TEXT = "Finishes  CR\nchrome\n";
  const collected = (day?: string) =>
    edited(FAMILY_COLLECTED, (copy) => {
      collectionOf(copy).finishes = [];
      Object.assign(sheetOf(copy), { textFile: "documents/text/rv100-sheet.txt", ...(day === undefined ? {} : { retrieved: day }) });
    });
  const site = edited(FAMILY_SIDECAR, (copy) =>
    Object.assign(copy, { optionImages: [], printedFinishes: { document: "documents/rv100-sheet.pdf", page: "PDF page 1", finishes: [{ code: "CR", name: "chrome" }] } }),
  );
  const finishesSource = (day?: string) =>
    family(collected(day), site, { "documents/text/rv100-sheet.txt": TEXT }).collection.sources.find((source) => source.label === "Tap Test, Data sheet (PDF): finishes");

  it("dates the finishes' source by the sheet's own day, else by the collection's as before", () => {
    expect(finishesSource(DOWNLOADED)).toEqual({ label: "Tap Test, Data sheet (PDF): finishes", file: `${FOLDER}/documents/rv100-sheet.pdf`, page: "PDF page 1", retrieved: DOWNLOADED });
    expect(finishesSource()?.retrieved).toBe("2026-11-15");
  });
});

describe("a product's sheet that its own technical table cites", () => {
  /** The mixer's page was read on a day of its own; its sheet prints its flow rate on page 5. */
  const WITH_TABLE = edited(FAMILY_COLLECTED, (copy) => {
    Object.assign(productOf(copy), { retrieved: "2026-11-22", technical: [{ label: "BASIN", norm: null, "1 BAR": "3,6", sourceUrl: "rv100-sheet.pdf#page=5" }] });
  });
  const SHOWS_TABLE = edited(FAMILY_SIDECAR, (copy) => {
    Object.assign(copy.products, {
      technical: { source: { el: "Το τεχνικό φύλλο του προϊόντος", en: "The product's technical sheet" }, columns: [{ heading: "1 BAR", value: "1 BAR" }] },
    });
    Object.assign(copy.glossary, { BASIN: "Νιπτήρας" });
  });

  it("dates the sheet's source by its own day, before its product's and the collection's", () => {
    const sheetDated = edited(WITH_TABLE, (copy) => {
      sheetOf(copy).retrieved = DOWNLOADED;
    });
    const [mixer] = family(sheetDated, SHOWS_TABLE).products;

    expect(() => ProductSchema.parse(mixer)).not.toThrow();
    expect(mixer?.sources).toEqual([
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-22" },
      { label: "Tap Test, Data sheet, technical (PDF)", file: `${FOLDER}/documents/rv100-sheet.pdf`, page: "PDF page 5", retrieved: DOWNLOADED },
    ]);
  });

  it("dates a sheet without a day of its own by its product's, as before", () => {
    expect(family(WITH_TABLE, SHOWS_TABLE).products[0]?.sources[1]?.retrieved).toBe("2026-11-22");
  });

  it("leaves the owner's confirmation of a code against the sheet dated by the confirmation, in its label", () => {
    const confirmed = { code: "RV 100/A", document: "documents/rv100-sheet.pdf", page: "1", date: "2026-11-20" };
    const site = edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { items: { "RV 100": { code: { confirmed } } } }));
    const sheetDated = edited(FAMILY_COLLECTED, (copy) => {
      sheetOf(copy).retrieved = DOWNLOADED;
    });

    expect(family(sheetDated, site).products[0]?.sources).toEqual(family(FAMILY_COLLECTED, site).products[0]?.sources);
  });
});

describe("a document's day of another form", () => {
  it.each([
    [
      "the collection's",
      edited(FAMILY_COLLECTED, (copy) => {
        documentsOf(copy)[0]!.retrieved = "29/11/2026";
      }),
      /scraping\/TAP-TEST\/RIVO\/data\/collected\.json: collection\.documents\[0\]\.retrieved: must be a date written YYYY-MM-DD/u,
    ],
    [
      "a product's",
      edited(FAMILY_COLLECTED, (copy) => {
        sheetOf(copy).retrieved = "2026-11-29T10:43:49";
      }),
      /scraping\/TAP-TEST\/RIVO\/data\/collected\.json: products\[0\]\.documents\[0\]\.retrieved: must be a date written YYYY-MM-DD/u,
    ],
  ])("is refused on %s document, naming the file and the field", (_, collected, message) => {
    expect(() => family(collected)).toThrow(message);
  });
});
