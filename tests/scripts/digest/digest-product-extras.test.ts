// What a product prints beyond its labelled specs, shown where the sidecar says so (scripts/lib/digest/product-extras.ts):
// its own technical table (a tap's flow rate at each pressure, printed on its technical sheet), read by the collection
// table's rules in the sidecar's products.technical; and its printed features (the attributes its page prints), each in
// Greek through the glossary, but one its printed description already states. Without the sidecar's word, a printed
// table or list of features stops the digest until leftOut names it, as every printed field does.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const firstProduct = (copy: unknown): Loose => ((copy as { products: Loose[] }).products[0] as Loose);
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;
const glossaryOf = (copy: unknown): Loose => (copy as { glossary: Loose }).glossary;
const setLeftOut = (copy: unknown, leftOut: Loose): void => {
  (copy as Loose).leftOut = leftOut;
};

/** The mixer prints its flow rate at two pressures for two outlets, on its sheet's page 5. */
const WITH_TABLE = edited(FAMILY_COLLECTED, (copy) => {
  firstProduct(copy).technical = [
    { label: "BASIN", labelIt: "LAVABO", norm: null, "1 BAR": "3,6", "3 BAR": "4,6", sourceUrl: "rv100-sheet.pdf#page=5" },
    { label: "HANDSHOWER", labelIt: "DOCCETTA", norm: null, "1 BAR": "6,2", "3 BAR": "8,3", sourceUrl: "rv100-sheet.pdf#page=5" },
  ];
});

const TABLE = {
  source: { el: "Το τεχνικό φύλλο του προϊόντος: η παροχή σε lt/min ανά πίεση", en: "The product's technical sheet: the flow rate in lt/min at each pressure" },
  columns: [
    { heading: "1 BAR", value: "1 BAR" },
    { heading: "3 BAR", value: "3 BAR" },
  ],
};

const SHOWS_TABLE = edited(FAMILY_SIDECAR, (copy) => {
  productsOf(copy).technical = TABLE;
  Object.assign(glossaryOf(copy), { BASIN: "Νιπτήρας", HANDSHOWER: "Ντουζάκι" });
  setLeftOut(copy, { "products[].technical[].labelIt": "The Italian label the sheet prints above the values." });
});

/** The mixer's page prints two attributes; its description states the first. */
const WITH_FEATURES = edited(FAMILY_COLLECTED, (copy) => {
  firstProduct(copy).description = "Single-lever basin mixer.\nWater Saving - water flow rate of 6 l/min or less.";
  firstProduct(copy).features = ["Water Saving", "Low lead"];
});

const SHOWS_FEATURES = edited(FAMILY_SIDECAR, (copy) => {
  productsOf(copy).features = true;
  Object.assign(glossaryOf(copy), {
    "Single-lever basin mixer.\nWater Saving - water flow rate of 6 l/min or less.": "Μπαταρία νιπτήρα μονής λαβής.\nΕξοικονόμηση νερού: παροχή έως 6 l/min.",
    "Low lead": "Χαμηλή περιεκτικότητα σε μόλυβδο",
    "Water Saving": "Εξοικονόμηση νερού",
  });
});

describe("a product's own technical table", () => {
  it("is the rows the product prints, in the sidecar's columns, its labels in Greek and its values as printed", () => {
    const { products } = family(WITH_TABLE, SHOWS_TABLE);
    const [mixer, spout] = products;

    expect(() => ProductSchema.parse(mixer)).not.toThrow();
    expect(mixer?.technical).toEqual({
      columns: ["1 BAR", "3 BAR"],
      source: TABLE.source,
      rows: [
        { label: { el: "Νιπτήρας", en: "BASIN" }, norm: "", values: ["3,6", "4,6"] },
        { label: { el: "Ντουζάκι", en: "HANDSHOWER" }, norm: "", values: ["6,2", "8,3"] },
      ],
    });
    expect(spout?.technical).toBeUndefined();
  });

  it("names the document and page its rows are printed on among the product's sources", () => {
    const [mixer, spout] = family(WITH_TABLE, SHOWS_TABLE).products;

    expect(mixer?.sources).toEqual([
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" },
      { label: "Tap Test, Data sheet, technical (PDF)", file: `${FOLDER}/documents/rv100-sheet.pdf`, page: "PDF page 5", retrieved: "2026-11-15" },
    ]);
    expect(spout?.sources).toHaveLength(1);
  });

  it("stops the digest on a printed table the sidecar gives no columns for, until leftOut names it", () => {
    expect(() => family(WITH_TABLE, FAMILY_SIDECAR)).toThrow(/collected\.json prints products\[\]\.technical, which the record does not show/);
  });

  it("names the product's own field when its table refuses a row", () => {
    const handshowerOnly = edited(SHOWS_TABLE, (copy) => {
      (productsOf(copy).technical as { columns: unknown[] }).columns = TABLE.columns.map((column) => ({ ...column, rows: { label: ["HANDSHOWER"] } }));
    });

    expect(() => family(WITH_TABLE, handshowerOnly)).toThrow(/products\.technical\.columns: the row "BASIN" \(products\[0\]\.technical\[0\]\) is in no column/);
  });

  it("stops the digest on a sidecar table that no product prints rows for", () => {
    expect(() => family(FAMILY_COLLECTED, edited(SHOWS_TABLE, (copy) => setLeftOut(copy, {})))).toThrow(/products\.technical: no product of collected\.json prints a technical table/);
  });
});

describe("a product's printed features", () => {
  it("are its features in Greek, but one its printed description already states", () => {
    const { products } = family(WITH_FEATURES, SHOWS_FEATURES);
    const [mixer, spout] = products;

    expect(() => ProductSchema.parse(mixer)).not.toThrow();
    expect(mixer?.features).toEqual([{ el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" }]);
    expect(spout?.features).toBeUndefined();
  });

  it("refuses a printed feature with no Greek in the glossary", () => {
    const noGreek = edited(SHOWS_FEATURES, (copy) => {
      delete glossaryOf(copy)["Low lead"];
    });

    expect(() => family(WITH_FEATURES, noGreek)).toThrow(/no Greek for "Low lead"/);
  });

  it("stop the digest without the sidecar's word, until leftOut names them", () => {
    const silent = edited(SHOWS_FEATURES, (copy) => {
      delete productsOf(copy).features;
    });

    expect(() => family(WITH_FEATURES, silent)).toThrow(/collected\.json prints products\[\]\.features, which the record does not show/);
  });

  it("stops the digest on the sidecar's word where no product prints a feature", () => {
    expect(() => family(FAMILY_COLLECTED, SHOWS_FEATURES)).toThrow(/products\.features: no product of collected\.json prints a feature/);
  });
});
