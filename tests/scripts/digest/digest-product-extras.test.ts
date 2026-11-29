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
const family = (collected: unknown, site: unknown, documentTexts: Readonly<Record<string, string>> = {}) =>
  digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER, documentTexts));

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

const secondProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[1] as Loose;
const NOTE = "Where the sheet prints it so.";

/** The spout prints a table of its own too: one outlet, on its own sheet's page 2. */
const BOTH_TABLES = edited(WITH_TABLE, (copy) => {
  const spout = secondProduct(copy);
  spout.documents = [{ file: "documents/spout-sheet.pdf", url: null, title: "Spout sheet", kind: "technical", pages: 2, textFile: null }];
  spout.technical = [{ label: "BASIN", labelIt: "LAVABO", norm: null, "1 BAR": "2,0", "3 BAR": "2,9", sourceUrl: "spout-sheet.pdf#page=2" }];
});

/** The sidecar's product table with entries for some products' sheets. */
const tableWith = (entries: Loose) =>
  edited(SHOWS_TABLE, (copy) => {
    Object.assign(productsOf(copy).technical as Loose, entries);
    Object.assign(glossaryOf(copy), { "Spout sheet": "Φύλλο στομίου" });
  });

const BASIN = { el: "Νιπτήρας", en: "BASIN" };

describe("the corrections of a product's own table", () => {
  it("each name the products whose sheets they correct, and only those products' tables take them", () => {
    const spoutPrintsNoThreeBar = edited(BOTH_TABLES, (copy) => {
      delete ((secondProduct(copy).technical as Loose[])[0] as Loose)["3 BAR"];
    });
    const site = tableWith({
      fixes: [{ label: "BASIN", field: "1 BAR", printed: "2,0", use: "2,1", note: NOTE, products: ["Rivo spout"] }],
      leaveOut: [{ label: "HANDSHOWER", note: NOTE, products: ["RV 100"] }],
      blanks: [{ label: "BASIN", column: "3 BAR", note: NOTE, products: ["Rivo spout"] }],
      unreadNorms: [{ label: "BASIN", note: NOTE, products: ["RV 100"] }],
    });
    const [mixer, spout] = family(spoutPrintsNoThreeBar, site, { "documents/text/spout-sheet.txt": "LAVABO BASIN 2,1" }).products;

    expect(mixer?.technical?.rows).toEqual([{ label: BASIN, norm: null, values: ["3,6", "4,6"] }]);
    expect(spout?.technical?.rows).toEqual([{ label: BASIN, norm: "", values: ["2,1", ""] }]);
  });

  it("leave a product whose rows are all left out no table, and its sheet no place among its sources", () => {
    const [mixer, spout] = family(BOTH_TABLES, tableWith({ leaveOut: [{ label: "BASIN", note: NOTE, products: ["Rivo spout"] }] })).products;

    expect(mixer?.technical?.rows).toHaveLength(2);
    expect(spout?.technical).toBeUndefined();
    expect(spout?.sources).toEqual([{ label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/spout", retrieved: "2026-11-15" }]);
  });

  it("are named by their own place in the sidecar when a product's table refuses one", () => {
    const site = tableWith({
      leaveOut: [
        { label: "BASIN", note: NOTE, products: ["Rivo spout"] },
        { label: "SHOWER", note: NOTE, products: ["RV 100"] },
      ],
    });

    expect(() => family(BOTH_TABLES, site)).toThrow(/site\.json: products\.technical\.leaveOut\[1\]: no row "SHOWER" matches/);
  });

  it.each([
    ["one that names no product", tableWith({ leaveOut: [{ label: "HANDSHOWER", note: NOTE }] }), /site\.json: products\.technical\.leaveOut\[0\]\.products: /],
    [
      "one that names a product printing no table",
      tableWith({ leaveOut: [{ label: "BASIN", note: NOTE, products: ["Rivo spout"] }] }),
      /site\.json: products\.technical\.leaveOut\[0\]\.products\[0\]: "Rivo spout" is no product of collected\.json that prints a technical table/,
    ],
    [
      "one that names no product of collected.json",
      tableWith({ blanks: [{ label: "BASIN", column: "3 BAR", note: NOTE, products: ["RV 100", "RV 999"] }] }),
      /site\.json: products\.technical\.blanks\[0\]\.products\[1\]: "RV 999" is no product of collected\.json that prints a technical table/,
    ],
  ])("refuse %s", (_, site, message) => {
    expect(() => family(WITH_TABLE, site)).toThrow(message);
  });
});

describe("a product's table as collected.json prints it", () => {
  it("is a list of rows: any other form is refused, not passed over", () => {
    const notAList = edited(WITH_TABLE, (copy) => {
      firstProduct(copy).technical = { label: "BASIN", norm: null, "1 BAR": "3,6", "3 BAR": "4,6", sourceUrl: "rv100-sheet.pdf#page=5" };
    });

    expect(() => family(notAList, SHOWS_TABLE)).toThrow(/collected\.json: products\[0\]\.technical: /);
  });

  it("names among the product's sources each document its rows cite, with its address and every page, each once", () => {
    const twoPages = edited(WITH_TABLE, (copy) => {
      const mixer = firstProduct(copy);
      (mixer.documents as Loose[])[0]!.url = "https://www.example.org/rivo/rv100-sheet.pdf";
      const rows = mixer.technical as Loose[];
      rows[1]!.sourceUrl = "rv100-sheet.pdf#page=6";
      rows.push({ ...rows[0], label: "SHOWER", sourceUrl: "rv100-sheet.pdf#page=5" });
    });
    const site = edited(SHOWS_TABLE, (copy) => Object.assign(glossaryOf(copy), { SHOWER: "Ντους" }));
    const [mixer] = family(twoPages, site).products;

    expect(mixer?.sources[1]).toEqual({
      label: "Tap Test, Data sheet, technical (PDF)",
      file: `${FOLDER}/documents/rv100-sheet.pdf`,
      url: "https://www.example.org/rivo/rv100-sheet.pdf",
      page: "PDF pages 5, 6",
      retrieved: "2026-11-15",
    });
  });

  it("refuses a row that cites a document the product does not hold", () => {
    const elsewhere = edited(WITH_TABLE, (copy) => {
      ((firstProduct(copy).technical as Loose[])[1] as Loose).sourceUrl = "other-sheet.pdf#page=2";
    });

    expect(() => family(elsewhere, SHOWS_TABLE)).toThrow(
      /collected\.json: products\[0\]\.technical\[1\]\.sourceUrl: "other-sheet\.pdf#page=2" cites other-sheet\.pdf, which is not one of this product's documents \(rv100-sheet\.pdf\)/,
    );
  });
});

describe("a product's printed features, read against what the page shows", () => {
  it("show a feature its printed description names only in a sentence its summary leaves out", () => {
    const summarised = edited(SHOWS_FEATURES, (copy) => {
      productsOf(copy).items = { "RV 100": { summary: { el: "Μπαταρία νιπτήρα μονής λαβής.", en: "Single-lever basin mixer." } } };
    });
    const [mixer] = family(WITH_FEATURES, summarised).products;

    expect(mixer?.features).toEqual([
      { el: "Εξοικονόμηση νερού", en: "Water Saving" },
      { el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" },
    ]);
  });

  it("show a feature printed twice once", () => {
    const twice = edited(WITH_FEATURES, (copy) => {
      firstProduct(copy).features = ["Low lead", "Low lead"];
    });

    expect(family(twice, SHOWS_FEATURES).products[0]?.features).toEqual([{ el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" }]);
  });

  it("read a feature written as a printed text by its words, and refuse a feature of any other form", () => {
    const asText = edited(WITH_FEATURES, (copy) => {
      firstProduct(copy).features = [{ text: "Low lead", sourceUrl: "https://www.example.org/rivo/rv100" }];
    });
    const asNumber = edited(WITH_FEATURES, (copy) => {
      firstProduct(copy).features = ["Low lead", 6];
    });

    expect(family(asText, SHOWS_FEATURES).products[0]?.features).toEqual([{ el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" }]);
    expect(() => family(asNumber, SHOWS_FEATURES)).toThrow(/collected\.json: products\[0\]\.features\[1\]: /);
  });
});

describe("the sidecar's word for a table or features where collected.json holds no products", () => {
  const NO_PRODUCTS = edited(FAMILY_COLLECTED, (copy) => {
    (copy as { products: unknown[] }).products = [];
  });

  it.each([
    ["a product table", edited(SHOWS_TABLE, (copy) => setLeftOut(copy, {})), /site\.json: products\.technical: no product of collected\.json prints a technical table/],
    ["features", SHOWS_FEATURES, /site\.json: products\.features: no product of collected\.json prints a feature/],
  ])("stops the digest for %s", (_, site, message) => {
    expect(() => family(NO_PRODUCTS, site)).toThrow(message);
  });
});
