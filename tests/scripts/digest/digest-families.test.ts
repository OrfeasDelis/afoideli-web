// The digest step for every family: what a collector prints is mapped through the sidecar, with no code per supplier.
// Technical tables become the record's technical table; decors printed with codes become products of the collection;
// colours printed per surface become colour × surface; absolute paths inside the collection folder are read as relative
// ones; a product's printed labels land on its family's fields; every image tied to an option needs a stated proof; a
// printed field the record does not show is named, with the reason, in the sidecar. Every value here is invented; none
// is a supplier's.
import { describe, expect, it } from "vitest";
import { CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, NBSP, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const TILE_FOLDER = "scraping/BRAND-TEST/TESSERA";
const TAP_FOLDER = "scraping/TAP-TEST/RIVO";
const tile = (collected: unknown, site: unknown, texts: Readonly<Record<string, string>> = {}) => digestCollection(input(collected, site, undefined, TILE_FOLDER, texts));
const tap = (collected: unknown = FAMILY_COLLECTED, site: unknown = FAMILY_SIDECAR) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, TAP_FOLDER));

// ---------------------------------------------------------------- paths

describe("absolute paths a collector wrote on another machine", () => {
  const absolute = edited(FAMILY_COLLECTED, (c) => {
    c.collection.finishes[0]!.swatch = "C:/Users/someone/Desktop/afoideli-web/scraping/TAP-TEST/RIVO/images/swatch-chrome.png";
    c.collection.documents[0]!.file = "C:\\Users\\someone\\afoideli-web\\scraping\\TAP-TEST\\RIVO\\documents\\rivo-catalogue.pdf";
    c.products[0]!.images[0]!.file = "/home/someone/afoideli-web/scraping/TAP-TEST/RIVO/images/rv100.jpg";
    c.products[0]!.documents[0]!.file = "/home/someone/afoideli-web/scraping/TAP-TEST/RIVO/documents/rv100-sheet.pdf";
  });

  it("reads a path inside the collection folder as the path relative to it, so the records are those of relative paths", () => {
    expect(tap(absolute)).toEqual(tap());
  });

  it("refuses a path outside the collection folder, naming the field", () => {
    const outside = edited(FAMILY_COLLECTED, (c) => {
      c.products[0]!.images[0]!.file = "/home/someone/Pictures/rv100.jpg";
    });

    expect(() => tap(outside)).toThrow(/collected\.json: products\[0\]\.images\[0\]\.file: "\/home\/someone\/Pictures\/rv100\.jpg" is not inside scraping\/TAP-TEST\/RIVO/);
  });
});

// ---------------------------------------------------------------- applications written as plain strings

describe("applications printed as plain words", () => {
  it("takes each word as an application text the sidecar maps", () => {
    const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { applications: ["floor", "wall/table top"] }));
    const site = edited(TILE_SIDECAR, (s) => Object.assign(s, { applications: [{ from: "floor", as: ["floor"] }, { from: "wall/table top", as: ["wall", "worktop"] }] }));

    expect(tile(collected, site).collection.applications).toEqual(["floor", "wall", "worktop"]);
  });
});

describe("features printed without a language", () => {
  it("are read as printed statements", () => {
    const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { features: [{ text: "The four sizes are modular, with a joint of 2 mm.", sourceUrl: null }] }));
    const site = edited(TILE_SIDECAR, (s) => s.facts.push({ el: "Αρμός 2 mm", en: "2 mm joint" }));

    expect(tile(collected, site).collection.facts).toContainEqual({ el: `Αρμός 2${NBSP}mm`, en: `2${NBSP}mm joint` });
  });
});

// ---------------------------------------------------------------- the record's name

describe("the record's name", () => {
  const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { name: "Tessera (a selection of the collector)" }));

  it("is the name the sidecar gives when collected.json prints it", () => {
    const site = { ...TILE_SIDECAR, name: { use: "Tessera", note: "The collector added a remark to the name." } };

    expect(tile(collected, site).collection.name).toBe("Tessera");
  });

  it("refuses a name collected.json does not print", () => {
    const site = { ...TILE_SIDECAR, name: { use: "Mosaico", note: "Invented." } };

    expect(() => tile(collected, site)).toThrow(/site\.json: name\.use: "Mosaico" is not printed in collected\.json/);
  });
});

// ---------------------------------------------------------------- captions that are titles, not «Στη φωτογραφία» rows

describe("a caption that names no role", () => {
  const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection.images[1]!, { caption: "TESSERA - 05 - Notte" }));

  it("stops the digest by default, since the rows need a role", () => {
    expect(() => tile(collected, TILE_SIDECAR)).toThrow(/collected\.json: collection\.images: the caption of images\/t-p5-1\.jpeg prints no role before/);
  });

  it("writes no rows when the sidecar says the caption is not a list of what is shown", () => {
    const site = edited(TILE_SIDECAR, (s) => Object.assign(s.media.hero, { caption: "none" }));

    expect(tile(collected, site).collection.media.hero?.shown).toBeUndefined();
  });
});

// ---------------------------------------------------------------- every option image needs a proof

describe("an image tied to an option", () => {
  const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection.colours[1]!, { swatch: "images/t-p4-2.jpeg" }));

  it("refuses a collector's tie the sidecar does not prove", () => {
    expect(() => tile(collected, TILE_SIDECAR)).toThrow(/site\.json: optionImages: collected\.json ties "Notte" to images\/t-p4-2\.jpeg; prove it in optionImages, or list the image in untied/);
  });

  it("leaves it untied when the sidecar says why", () => {
    const site = { ...TILE_SIDECAR, untied: [{ image: "images/t-p4-2.jpeg", note: "The swatch is not printed next to the name." }] };

    expect(tile(collected, site).collection.colours[1]).toEqual({ id: "notte", name: "Notte", swatch: null, status: "documented" });
  });

  it("refuses an untied entry for an image no option is tied to", () => {
    const site = { ...TILE_SIDECAR, untied: [{ image: "images/t-p2-1.jpeg", note: "Nothing." }] };

    expect(() => tile(TILE_COLLECTED, site)).toThrow(/site\.json: untied\[0\]\.image: "images\/t-p2-1\.jpeg" is tied to no option in collected\.json/);
  });
});

// ---------------------------------------------------------------- printed fields the record does not show

describe("a printed field the digest does not map", () => {
  const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { year: "2026", series: [{ name: "A" }] }));

  it("refuses it until the sidecar names it in leftOut with the reason", () => {
    expect(() => tile(collected, TILE_SIDECAR)).toThrow(/site\.json: leftOut: collected\.json prints collection\.year, which the record does not show; give the reason in leftOut/);
  });

  it("passes once each is named", () => {
    const site = { ...TILE_SIDECAR, leftOut: { "collection.year": "The year of the catalogue, not of the design.", "collection.series": "Not this collection." } };

    expect(() => tile(collected, site)).not.toThrow();
  });

  it("names a field of a list's entries with [] and refuses an entry that names nothing printed", () => {
    const decorKind = edited(TILE_COLLECTED, (c) => Object.assign(c.collection.decors[0]!, { kind: "decor" }));

    expect(() => tile(decorKind, TILE_SIDECAR)).toThrow(/collection\.decors\[\]\.kind/);
    expect(() => tile(TILE_COLLECTED, { ...TILE_SIDECAR, leftOut: { "collection.nothing": "x" } })).toThrow(/site\.json: leftOut\["collection\.nothing"\]: collected\.json prints nothing there/);
  });
});

// ---------------------------------------------------------------- technical tables

const TECH_ROWS = [
  { sheet: "both", label: "Production type", norm: null, value: "Fine porcelain stoneware", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "6 mm", label: "Water absorption", norm: null, value: "0,08%", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "9 mm", label: "Water absorption", norm: "ISO 10545-3", value: "0,08%", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "6 mm", label: "Breaking strength", norm: null, value: "1350 N", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "9 mm", label: "Breaking strength", norm: "ISO 10545-6", value: "2200 N", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "6 mm", label: "Frost resistance", norm: "ISO 10545-12", value: "Minimum class B Resistant", sourceUrl: "Journal.pdf#page=11" },
  { sheet: "9 mm", label: null, norm: "DCOF", value: "> 0,42", sourceUrl: "Journal.pdf#page=11" },
];
const TECH_COLLECTED = edited(TILE_COLLECTED, (c) => {
  Object.assign(c.collection, { technical: TECH_ROWS });
  Object.assign(c.collection.documents[0]!, { textFile: "documents/text/Journal.txt" });
});
const TECH_TEXTS = { "documents/text/Journal.txt": "Breaking strength ≥ 700 … ISO 10545-4 … Frost resistance Required Resistant" };
const TECH_SIDECAR = edited(TILE_SIDECAR, (s) => {
  Object.assign(s, {
    technical: {
      source: { el: "Τεχνικό φύλλο, σελίδα 11", en: "Technical sheet, page 11" },
      columns: [
        { heading: "6 mm", value: "value", rows: { sheet: ["6 mm", "both"] } },
        { heading: "9 mm", value: "value", rows: { sheet: ["9 mm", "both"] } },
      ],
      fixes: [{ label: "Breaking strength", rows: { sheet: ["9 mm"] }, field: "norm", printed: "ISO 10545-6", use: "ISO 10545-4", note: "The text layer shifts the norms by one row." }],
      leaveOut: [{ label: "Frost resistance", rows: { sheet: ["6 mm"] }, note: "The collected value joins two printed cells." }],
    },
  });
  Object.assign(s.glossary, {
    "Production type": "Τύπος παραγωγής",
    "Fine porcelain stoneware": "Λεπτό πορσελανάτο γρες",
    "Water absorption": "Απορρόφηση νερού",
    "Breaking strength": "Φορτίο θραύσης",
    DCOF: "DCOF",
  });
});

describe("a technical table", () => {
  const technical = () => tile(TECH_COLLECTED, TECH_SIDECAR, TECH_TEXTS).collection.technical;

  it("lays the rows out in the sidecar's columns, one row per printed label, its norm and its values as printed", () => {
    expect(technical()).toEqual({
      columns: [`6${NBSP}mm`, `9${NBSP}mm`],
      source: { el: "Τεχνικό φύλλο, σελίδα 11", en: "Technical sheet, page 11" },
      rows: [
        { label: { el: "Τύπος παραγωγής", en: "Production type" }, norm: "", values: [{ el: "Λεπτό πορσελανάτο γρες", en: "Fine porcelain stoneware" }, { el: "Λεπτό πορσελανάτο γρες", en: "Fine porcelain stoneware" }], span: true },
        { label: { el: "Απορρόφηση νερού", en: "Water absorption" }, norm: "ISO 10545-3", values: ["0,08%", "0,08%"], span: true },
        { label: { el: "Φορτίο θραύσης", en: "Breaking strength" }, norm: "ISO 10545-4", values: [`1350${NBSP}N`, `2200${NBSP}N`] },
        { label: { el: "DCOF", en: "DCOF" }, norm: "", values: [null, "> 0,42"] },
      ],
    });
  });

  describe("a row's norm", () => {
    const unread = (entry: object) =>
      edited(TECH_SIDECAR, (s) => Object.assign((s as unknown as { technical: object }).technical, { unreadNorms: [{ note: "The sheet prints its norm in a column collected.json does not tie (page 11).", ...entry }] }));
    const norms = (site: unknown) => Object.fromEntries((tile(TECH_COLLECTED, site, TECH_TEXTS).collection.technical?.rows ?? []).map((row) => [row.label.en, row.norm]));

    it("is \"\" where collected.json prints none (the row named by its printed norm too), a sibling's printed norm where one prints it", () => {
      expect(norms(TECH_SIDECAR)).toEqual({ "Production type": "", "Water absorption": "ISO 10545-3", "Breaking strength": "ISO 10545-4", DCOF: "" });
    });

    it("stays null, unknown, where the sidecar names it printed but not read", () => {
      const site = unread({ label: "Production type" });

      expect(norms(site)["Production type"]).toBeNull();
      expect(() => CollectionSchema.parse(tile(TECH_COLLECTED, site, TECH_TEXTS).collection)).not.toThrow();
    });

    it.each([
      ["a row the table does not hold", { label: "Slip" }, /site\.json: technical\.unreadNorms\[0\]: no row "Slip" matches/],
      ["a row whose norm is printed, by itself or a row of the same label", { label: "Water absorption", rows: { sheet: ["6 mm"] } }, /site\.json: technical\.unreadNorms\[0\]: "Water absorption" prints its norm "ISO 10545-3"/],
      ["a row named by its printed norm", { label: "DCOF" }, /site\.json: technical\.unreadNorms\[0\]: "DCOF" is named by its printed norm/],
    ])("refuses an unread norm of %s", (_, entry, message) => {
      expect(() => tile(TECH_COLLECTED, unread(entry), TECH_TEXTS)).toThrow(message);
    });
  });

  it("writes a record the content schema accepts", () => {
    expect(() => CollectionSchema.parse(tile(TECH_COLLECTED, TECH_SIDECAR, TECH_TEXTS).collection)).not.toThrow();
  });

  it.each([
    ["a row no column takes", edited(TECH_SIDECAR, (s) => (s as unknown as { technical: { columns: unknown[] } }).technical.columns.pop()), /site\.json: technical\.columns: the row "Water absorption" \(collection\.technical\[2\]\) is in no column/],
    ["a correction of a value the row does not hold", edited(TECH_SIDECAR, (s) => Object.assign((s as unknown as { technical: { fixes: object[] } }).technical.fixes[0]!, { printed: "ISO 10545-9" })), /site\.json: technical\.fixes\[0\]\.printed: the row prints "ISO 10545-6", not "ISO 10545-9"/],
    ["a correction the sources do not print", edited(TECH_SIDECAR, (s) => Object.assign((s as unknown as { technical: { fixes: object[] } }).technical.fixes[0]!, { use: "ISO 10545-7" })), /site\.json: technical\.fixes\[0\]\.use: "ISO 10545-7" is printed neither in collected\.json nor in a collected document's text/],
    ["a row left out that does not exist", edited(TECH_SIDECAR, (s) => Object.assign((s as unknown as { technical: { leaveOut: object[] } }).technical.leaveOut[0]!, { label: "Slip" })), /site\.json: technical\.leaveOut\[0\]: no row "Slip" matches/],
  ])("refuses %s", (_, site, message) => {
    expect(() => tile(TECH_COLLECTED, site, TECH_TEXTS)).toThrow(message);
  });

  it("keeps a cell the source prints blank as blank, and leaves a cell no one read unknown (null)", () => {
    const site = edited(TECH_SIDECAR, (s) =>
      Object.assign((s as unknown as { technical: object }).technical, { blanks: [{ label: "DCOF", column: "6 mm", note: "The sheet prints the 6 mm cell of DCOF empty (page 11)." }] }),
    );
    const rows = tile(TECH_COLLECTED, site, TECH_TEXTS).collection.technical?.rows ?? [];

    expect(rows.find((row) => row.label.en === "DCOF")?.values).toEqual(["", "> 0,42"]);
    expect(technical()?.rows.find((row) => row.label.en === "DCOF")?.values).toEqual([null, "> 0,42"]);
    expect(() => CollectionSchema.parse(tile(TECH_COLLECTED, site, TECH_TEXTS).collection)).not.toThrow();
  });

  it.each([
    ["a blank cell of a row the table does not hold", { label: "Slip", column: "6 mm" }, /site\.json: technical\.blanks\[0\]: no row "Slip" matches/],
    ["a blank cell of a column the table does not have", { label: "DCOF", column: "12 mm" }, /site\.json: technical\.blanks\[0\]\.column: "12 mm" is not a column \(6 mm, 9 mm\)/],
    ["a blank cell that holds a value", { label: "DCOF", column: "9 mm" }, /site\.json: technical\.blanks\[0\]: "DCOF" holds "> 0,42" in "9 mm"/],
  ])("refuses %s", (_, blank, message) => {
    const site = edited(TECH_SIDECAR, (s) => Object.assign((s as unknown as { technical: object }).technical, { blanks: [{ ...blank, note: "Printed empty." }] }));

    expect(() => tile(TECH_COLLECTED, site, TECH_TEXTS)).toThrow(message);
  });

  describe("a blank in one of two rows of the same label under different norms", () => {
    const collected = edited(TECH_COLLECTED, (c) =>
      (c.collection.technical as object[]).push(
        { sheet: "6 mm", label: "Slip resistance", norm: "DIN 51130", value: "R10" },
        { sheet: "9 mm", label: "Slip resistance", norm: "DIN 51097", value: "A" },
      ),
    );
    const blanked = (blank: object) =>
      edited(TECH_SIDECAR, (s) => {
        Object.assign((s as unknown as { technical: object }).technical, { blanks: [{ label: "Slip resistance", column: "9 mm", note: "The 9 mm sheet prints no such row.", ...blank }] });
        Object.assign(s.glossary, { "Slip resistance": "Αντιολισθητικότητα" });
      });

    it("is kept blank in the row of the norm it names, the other row untouched", () => {
      const rows = tile(collected, blanked({ norm: "DIN 51130" }), TECH_TEXTS).collection.technical?.rows ?? [];

      expect(rows.filter((row) => row.label.en === "Slip resistance").map((row) => [row.norm, row.values])).toEqual([
        ["DIN 51130", ["R10", ""]],
        ["DIN 51097", [null, "A"]],
      ]);
    });

    it("is refused without a norm where the other row holds the cell, and with a norm no row of the label prints", () => {
      expect(() => tile(collected, blanked({}), TECH_TEXTS)).toThrow(/site\.json: technical\.blanks\[0\]: "Slip resistance" holds "A" in "9 mm"/);
      expect(() => tile(collected, blanked({ norm: "DIN 99" }), TECH_TEXTS)).toThrow(/site\.json: technical\.blanks\[0\]: no row "Slip resistance" \(DIN 99\) matches/);
    });
  });

  it("refuses two values for one cell", () => {
    const twice = edited(TECH_COLLECTED, (c) => (c.collection.technical as object[]).push({ sheet: "6 mm", label: "Water absorption", norm: null, value: "0,1%" }));

    expect(() => tile(twice, TECH_SIDECAR, TECH_TEXTS)).toThrow(/site\.json: technical\.columns\[0\]: "Water absorption" has two values in "6 mm": 0,08%, 0,1%/);
  });
});

describe("a technical table's printed words on the Greek page", () => {
  const collected = edited(TECH_COLLECTED, (c) =>
    (c.collection.technical as object[]).push({ sheet: "9 mm", label: "Slip resistance", norm: "DIN 51130", required: "–", value: "R10 15x15 and 7,4x15 – Matt", sourceUrl: "Journal.pdf#page=11" }),
  );
  const site = edited(TECH_SIDECAR, (s) => {
    (s as unknown as { technical: { columns: object[] } }).technical.columns.unshift({ heading: "Value required", value: "required" });
    Object.assign(s.glossary, { "Slip resistance": "Αντιολισθητικότητα" });
  });
  const digest = (sidecar: unknown = site) => tile(collected, sidecar, TECH_TEXTS).collection;

  it("gives a heading and a value the glossary's Greek for their words only, the English as printed", () => {
    const technical = digest().technical;

    expect(technical?.columns).toEqual([{ el: "Απαιτούμενη τιμή", en: "Value required" }, `6${NBSP}mm`, `9${NBSP}mm`]);
    expect(technical?.rows.find((row) => row.label.en === "Slip resistance")?.values).toEqual(["–", null, { el: "R10 15x15 και 7,4x15 – ματ", en: "R10 15x15 and 7,4x15 – Matt" }]);
  });

  it("keeps a heading or a value without such a word a plain string, and a value the sidecar's glossary gives whole in that Greek", () => {
    const technical = digest().technical;

    expect(technical?.rows.find((row) => row.label.en === "Water absorption")?.values).toEqual([null, "0,08%", "0,08%"]);
    expect(technical?.rows.find((row) => row.label.en === "Production type")?.values.slice(1)).toEqual([
      { el: "Λεπτό πορσελανάτο γρες", en: "Fine porcelain stoneware" },
      { el: "Λεπτό πορσελανάτο γρες", en: "Fine porcelain stoneware" },
    ]);
    expect(tile(TECH_COLLECTED, TECH_SIDECAR, TECH_TEXTS).collection.technical?.columns).toEqual([`6${NBSP}mm`, `9${NBSP}mm`]);
  });

  it("says in unknown which printed words the Greek translates, and says nothing when it translates none", () => {
    expect(digest().unknown).toContain(
      "The source prints no Greek: on the Greek page the technical table gives the printed words «Value required» as «Απαιτούμενη τιμή», «and» as «και» and «Matt» as «ματ», through the site's word list (scripts/lib/digest/words.ts); figures, units, classes, codes, norms and names stay as printed, and the English page shows the table as printed. The Greek awaits the owner's review.",
    );
    expect(tile(TECH_COLLECTED, TECH_SIDECAR, TECH_TEXTS).collection.unknown?.some((line) => line.includes("technical glossary"))).toBe(false);
  });

  it("still finds a blank by the column's printed heading, and writes a record the content schema accepts", () => {
    const blanked = edited(site, (s) =>
      Object.assign((s as unknown as { technical: object }).technical, { blanks: [{ label: "DCOF", column: "Value required", note: "The sheet prints the required value of DCOF empty (page 11)." }] }),
    );
    const record = digest(blanked);

    expect(record.technical?.rows.find((row) => row.label.en === "DCOF")?.values[0]).toBe("");
    expect(() => CollectionSchema.parse(record)).not.toThrow();
  });
});

// ---------------------------------------------------------------- decors printed with codes

const DECOR_ROWS = [
  { name: "Groove Alba - Rigata", size: "60x120", thickness: "9 mm", surface: "RIGATA", code: "TG01", image: "images/d-groove-alba.jpg", family: "Groove", sourceUrl: "Journal.pdf#page=6" },
  { name: "Groove Notte - Rigata", size: "60x120", thickness: "9 mm", surface: "RIGATA", code: "TG02", image: "images/d-groove-notte.jpg", family: "Groove", sourceUrl: "Journal.pdf#page=6" },
  { name: "Step Alba - Glossy", size: "33x120x3", thickness: "9 mm", surface: "Glossy", code: "TS11", image: null, family: "Step", sourceUrl: "Journal.pdf#page=6" },
  { name: "Step Alba - Matte", size: "33x120x3", thickness: "9 mm", surface: "Matte", code: "TS12", image: null, family: "Step", sourceUrl: "Journal.pdf#page=6" },
];
const DECOR_COLLECTED = edited(TILE_COLLECTED, (c) => {
  Object.assign(c.collection, { decors: DECOR_ROWS });
  c.collection.images.push(
    { file: "images/d-groove-alba.jpg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=6", kind: "detail", caption: null, width: 800, height: 800 },
    { file: "images/d-groove-notte.jpg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=6", kind: "detail", caption: null, width: 800, height: 800 },
  );
});
const DECOR_SIDECAR = edited(TILE_SIDECAR, (s) => {
  Object.assign(s, {
    decorProducts: {
      by: "family",
      types: { Groove: { el: "Διακοσμητικό", en: "Decor" }, Step: { el: "Σκαλοπάτι", en: "Step" } },
      imageMode: "context",
      proof: "The decor table prints each row with its own photograph.",
    },
  });
  Object.assign(s.glossary, { RIGATA: "RIGATA", Glossy: "Γυαλιστερή", Matte: "Ματ" });
});

describe("decors printed with codes", () => {
  const decors = () => tile(DECOR_COLLECTED, DECOR_SIDECAR);

  it("become one product of the collection per printed family, every one a valid product record", () => {
    const { products, collection } = decors();

    expect(products.map((product) => product.slug)).toEqual(["brand-test-tessera-groove", "brand-test-tessera-step"]);
    for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
    expect(collection.facts).toEqual([{ el: "2 χρώματα", en: "2 colours" }]);
  });

  it("give each row a finish named by the collection's colour it prints, coded in one size row, with the row's photograph", () => {
    const [groove] = decors().products;

    expect(groove).toMatchObject({
      name: "Groove",
      brand: "brand-test",
      collection: "brand-test-tessera",
      category: "tiles",
      type: { el: "Διακοσμητικό", en: "Decor" },
      imageMode: "context",
      finishes: [
        { id: "alba", name: "Alba", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented", note: { el: "TG01", en: "TG01" }, image: 0 },
        { id: "notte", name: "Notte", swatch: null, status: "documented", note: { el: "TG02", en: "TG02" }, image: 1 },
      ],
      formats: [{ format: "60x120", thickness: 9, codes: { alba: "TG01", notte: "TG02" } }],
      keyFacts: [
        { label: { el: "Μέγεθος", en: "Size" }, value: "60x120" },
        { label: { el: "Επιφάνεια", en: "Surface" }, value: "RIGATA" },
      ],
    });
    expect(groove?.gallery.map((image) => image.src)).toEqual(["/media/brand-test/brand-test-tessera-groove/d-groove-alba.webp", "/media/brand-test/brand-test-tessera-groove/d-groove-notte.webp"]);
  });

  it("group a family's finishes by surface when it prints more than one", () => {
    const step = decors().products[1];

    expect(step?.finishes).toEqual([
      { id: "alba-glossy", name: "Alba", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented", note: { el: "TS11", en: "TS11" }, group: { el: "Γυαλιστερή", en: "Glossy" } },
      { id: "alba-matte", name: "Alba", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented", note: { el: "TS12", en: "TS12" }, group: { el: "Ματ", en: "Matte" } },
    ]);
    expect(step?.formats).toEqual([{ format: "33x120x3", thickness: 9, codes: { "alba-glossy": "TS11", "alba-matte": "TS12" } }]);
    expect(step?.media.card.src).toBeNull();
  });

  describe("a family whose rows all print one drawing", () => {
    const DRAWING = { file: "images/step-drawing.png", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=6", kind: "detail", caption: "Stylised step", width: 570, height: 148 };
    const collected = edited(DECOR_COLLECTED, (c) => {
      for (const row of (c.collection.decors as unknown as { family: string; image: string | null }[]).filter((entry) => entry.family === "Step")) row.image = DRAWING.file;
      c.collection.images.push(DRAWING as never);
    });
    const shared = (reasons: Readonly<Record<string, string>>) =>
      edited(DECOR_SIDECAR, (s) => Object.assign((s as unknown as { decorProducts: object }).decorProducts, { shared: reasons }));
    const REASON = "Every Step row prints the same stylised drawing: it shows the piece's shape, not its colour.";

    it("shows the drawing as the product's picture, ties no finish to it and names no colour in its alt text", () => {
      const step = tile(collected, shared({ Step: REASON })).products[1]!;

      expect(step.gallery).toMatchObject([{ src: "/media/brand-test/brand-test-tessera-step/step-drawing.webp", alt: { el: "Step, σκαλοπάτι", en: "Step, step" } }]);
      expect(step.finishes.every((finish) => !("image" in finish))).toBe(true);
      expect(step.unknown).toContain(REASON);
      expect(step.summary).toBeNull();
      expect(() => ProductSchema.parse(step)).not.toThrow();
    });

    it("counts files collected from one address as one drawing", () => {
      const copies = edited(DECOR_COLLECTED, (c) => {
        const steps = (c.collection.decors as unknown as { family: string; image: string | null }[]).filter((entry) => entry.family === "Step");
        steps.forEach((row, at) => {
          row.image = `images/step-${at}.png`;
          c.collection.images.push({ ...DRAWING, file: row.image, url: "https://example.org/step.png" } as never);
        });
      });
      const step = tile(copies, shared({ Step: REASON })).products[1]!;

      expect(step.gallery.map((image) => image.src)).toEqual(["/media/brand-test/brand-test-tessera-step/step-0.webp"]);
    });

    it("refuses a family whose rows print different photographs, and a family no row prints", () => {
      expect(() => tile(DECOR_COLLECTED, shared({ Groove: REASON }))).toThrow(/site\.json: decorProducts\.shared\["Groove"\]: its rows print 2 different photographs/);
      expect(() => tile(collected, shared({ Plinth: REASON }))).toThrow(/site\.json: decorProducts\.shared\["Plinth"\]: no decor row prints this family \(Groove, Step\)/);
    });
  });

  it("give a row printed in two or three of the collection's colours, with one code, one finish named by them as printed", () => {
    const collected = edited(DECOR_COLLECTED, (c) => {
      (c.collection.decors as object[]).push(
        { name: "Groove Alba-Notte - Rigata", size: "60x120", thickness: "9 mm", surface: "RIGATA", code: "TG03", image: null, family: "Groove", sourceUrl: "Journal.pdf#page=6" },
        { name: "Groove Notte-Alba - Rigata", size: "60x120", thickness: "9 mm", surface: "RIGATA", code: "TG04", image: null, family: "Groove", sourceUrl: "Journal.pdf#page=6" },
      );
    });
    const [groove] = tile(collected, DECOR_SIDECAR).products;

    expect(() => ProductSchema.parse(groove)).not.toThrow();
    expect(groove?.finishes.slice(2)).toEqual([
      { id: "alba-notte", name: "Alba-Notte", swatch: null, status: "documented", note: { el: "TG03", en: "TG03" } },
      { id: "notte-alba", name: "Notte-Alba", swatch: null, status: "documented", note: { el: "TG04", en: "TG04" } },
    ]);
    expect(groove?.formats[0]?.codes).toEqual({ alba: "TG01", notte: "TG02", "alba-notte": "TG03", "notte-alba": "TG04" });
  });

  it("keep a size the rows print no thickness for unknown, and say so in the product's unknown", () => {
    const collected = edited(DECOR_COLLECTED, (c) => {
      for (const row of (c.collection.decors as unknown as { family: string; thickness: string | null }[]).filter((entry) => entry.family === "Step")) row.thickness = null;
    });
    const [groove, step] = tile(collected, DECOR_SIDECAR).products;

    expect(step?.formats).toEqual([{ format: "33x120x3", thickness: null, codes: { "alba-glossy": "TS11", "alba-matte": "TS12" } }]);
    expect(step?.unknown).toContain(
      "The source prints no thickness for the size «33x120x3»: the thickness stays null, unknown (the site's placeholder in review), and the record cannot be published until a source prints it.",
    );
    expect(groove?.unknown?.filter((line) => line.includes("thickness"))).toEqual([]);
  });

  it("leave out a withheld code's row, and a family left with none", () => {
    const site = (codes: readonly string[]) => edited(DECOR_SIDECAR, (s) => Object.assign(s, { withheld: codes.map((code) => ({ code, note: "Disputed." })) }));

    expect(tile(DECOR_COLLECTED, site(["TG02"])).products[0]?.finishes.map((finish) => finish.id)).toEqual(["alba"]);
    expect(tile(DECOR_COLLECTED, site(["TS11", "TS12"])).products.map((product) => product.name)).toEqual(["Groove"]);
  });

  it("refuse a row whose colours are not printed together, one beside the other", () => {
    const collected = edited(DECOR_COLLECTED, (c) => Object.assign((c.collection.decors as object[])[0]!, { name: "Groove Alba Rigata Notte" }));

    expect(() => tile(collected, DECOR_SIDECAR)).toThrow(/collected\.json: collection\.decors\[0\]\.name: "Groove Alba Rigata Notte" names two colours \(Alba, Notte\) of the collection apart/);
  });

  it.each([
    ["a row that names no colour of the collection", edited(DECOR_COLLECTED, (c) => Object.assign((c.collection.decors as object[])[0]!, { name: "Groove Rosa - Rigata" })), DECOR_SIDECAR, /collected\.json: collection\.decors\[0\]\.name: "Groove Rosa - Rigata" names no colour of the collection/],
    [
      "a row that prints a colour's name only inside a longer word",
      edited(DECOR_COLLECTED, (c) => Object.assign((c.collection.decors as object[])[0]!, { name: "Groove Albatros - Rigata" })),
      DECOR_SIDECAR,
      /collected\.json: collection\.decors\[0\]\.name: "Groove Albatros - Rigata" names no colour of the collection/,
    ],
    ["a row with no code", edited(DECOR_COLLECTED, (c) => Object.assign((c.collection.decors as object[])[1]!, { code: null })), DECOR_SIDECAR, /collected\.json: collection\.decors\[1\]\.code: a decor product's row prints a code/],
    ["a family with no type", DECOR_COLLECTED, edited(DECOR_SIDECAR, (s) => delete (s as unknown as { decorProducts: { types: Record<string, unknown> } }).decorProducts.types.Step), /site\.json: decorProducts\.types: no type for "Step"/],
  ])("refuse %s", (_, collected, site, message) => {
    expect(() => tile(collected, site)).toThrow(message);
  });
});

describe("decors printed without codes", () => {
  it("stay one line each, with their real size and the sidecar's word for them", () => {
    const collected = edited(TILE_COLLECTED, (c) =>
      Object.assign(c.collection, { decors: [{ name: "A", size: "3,8x3,8x3,8 cm", thickness: null, realSize: "39x39x39 mm +-2 mm", surface: null, colours: [], codes: {}, image: null }] }),
    );
    const site = { ...TILE_SIDECAR, decorLines: { one: { el: "Ειδικό τεμάχιο", en: "Special piece" }, other: { el: "Ειδικά τεμάχια", en: "Special pieces" } } };

    expect(tile(collected, site).collection.facts[1]).toEqual({
      el: `Ειδικό τεμάχιο A: 3,8x3,8x3,8${NBSP}cm, πραγματικό μέγεθος 39x39x39${NBSP}mm +-2${NBSP}mm.`,
      en: `Special piece A: 3,8x3,8x3,8${NBSP}cm, real size 39x39x39${NBSP}mm +-2${NBSP}mm.`,
    });
  });
});

// ---------------------------------------------------------------- colours printed per surface

describe("colours printed with their surface's word", () => {
  const collected = edited(TILE_COLLECTED, (c) => {
    Object.assign(c.collection, {
      colours: [
        { name: "Alba Natural", swatch: "images/t-p4-1.jpeg", sourceUrl: "Journal.pdf#page=4" },
        { name: "Alba Rigata", swatch: "images/t-p4-2.jpeg", sourceUrl: "Journal.pdf#page=4" },
        { name: "Notte Natural", swatch: null, sourceUrl: "Journal.pdf#page=4" },
        { name: "Notte Rigata", swatch: null, sourceUrl: "Journal.pdf#page=4" },
      ],
    });
    Object.assign(c.collection.sizes[0]!, { codes: { "Alba Natural": "TS01", "Alba Rigata": "TS03", "Notte Natural": "TS02", "Notte Rigata": "TS04" } });
  });
  const site = edited(TILE_SIDECAR, (s) => {
    Object.assign(s, {
      coloursBySurface: true,
      optionImages: [
        { option: "Alba", image: "images/t-p4-1.jpeg", surfaces: ["natural finish"], proof: "Printed under «Alba Natural»." },
        { option: "Alba", image: "images/t-p4-2.jpeg", surfaces: ["RIGATA"], proof: "Printed under «Alba Rigata»." },
      ],
    });
    s.surfaces[0]!.codeKey = "{colour} Natural";
  });

  it("are the colours the surfaces' words wrap, each with its material image per surface", () => {
    const { collection } = tile(collected, site);

    expect(collection.colours).toEqual([
      { id: "alba", name: "Alba", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented" },
      { id: "notte", name: "Notte", swatch: null, status: "documented" },
    ]);
    expect(collection.material).toEqual({
      alba: { natural: { src: "/media/brand-test/tessera/t-p4-1.webp", swatch: "/media/brand-test/tessera/t-p4-1.webp" }, rigata: { src: "/media/brand-test/tessera/t-p4-2.webp", swatch: "/media/brand-test/tessera/t-p4-2.webp" } },
    });
    expect(collection.formats).toEqual({
      natural: [{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { alba: "TS01", notte: "TS02" } }],
      rigata: [{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { alba: "TS03", notte: "TS04" } }],
    });
  });

  it("refuses a colour no surface's word names", () => {
    const stray = edited(collected, (c) => c.collection.colours.push({ name: "Rosa Lucida", swatch: null, sourceUrl: null } as never));

    expect(() => tile(stray, site)).toThrow(/collected\.json: collection\.colours\[4\]\.name: "Rosa Lucida" is in no surface's codeKey/);
  });

  it("refuses a proof that contradicts the collector's swatch of that colour in that surface", () => {
    const wrong = edited(site, (s) => Object.assign(s.optionImages[1]!, { image: "images/t-p2-1.jpeg" }));

    expect(() => tile(collected, wrong)).toThrow(/site\.json: optionImages\[1\]: "Alba" in RIGATA is tied to images\/t-p2-1\.jpeg, but collected\.json ties it to images\/t-p4-2\.jpeg/);
  });
});

// ---------------------------------------------------------------- a product family's printed labels and the family's fields

const SPEC_COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.products[0]!, {
    type: "Basin mixer (page label MIX)",
    description: "Single-lever basin mixer. A premium object for every bathroom.",
    specs: [
      { label: "Flow rate", value: "5 l/min" },
      { label: "Mounting", value: "Deck-mount" },
      { label: "Dimensions (cm)", value: "12 x 20" },
      { label: "EAN", value: "4000000000001" },
      { label: "Weight", value: "2 kg" },
    ],
  });
  c.products[0]!.images.push({ file: "images/rv100-drawing.png", url: null, pageUrl: null, kind: "drawing", caption: null, width: 1000, height: 1400 } as never);
});
const SPEC_SIDECAR = edited(FAMILY_SIDECAR, (s) => {
  Object.assign(s.products, {
    imageKinds: ["product"],
    specs: {
      "Flow rate": { key: "flowRate" },
      Mounting: { key: "mounting" },
      "Dimensions (cm)": { key: "dimensions", label: { el: "Διαστάσεις (cm)", en: "Dimensions (cm)" } },
      EAN: { leaveOut: "One finish's barcode only." },
      Weight: { key: "dimensions", label: { el: "Βάρος", en: "Weight" } },
    },
    items: {
      "RV 100": {
        type: "Basin mixer",
        summary: { el: "Μπαταρία νιπτήρα μονής λαβής.", en: "Single-lever basin mixer." },
        slug: "basin-mixer",
        leaveOut: ["Weight"],
        unknown: ["The cartridge is not printed."],
        flags: ["The page and the sheet print different flow rates."],
      },
    },
  });
  Object.assign(s.glossary, { "Deck-mount": "Επιτραπέζια" });
});
const specs = () => tap(SPEC_COLLECTED, SPEC_SIDECAR).products[0]!;

describe("a product's printed labels", () => {
  it("land on the family's fields in the family's order, labelled by the family or the sidecar, values as printed or in the glossary's Greek", () => {
    expect(specs().keyFacts).toEqual([
      { label: { el: "Κωδικός", en: "Code" }, value: "RV 100" },
      { label: { el: "Τοποθέτηση", en: "Mounting" }, value: { el: "Επιτραπέζια", en: "Deck-mount" } },
      { label: { el: "Παροχή", en: "Flow rate" }, value: `5${NBSP}l/min` },
      { label: { el: "Διαστάσεις (cm)", en: "Dimensions (cm)" }, value: "12 x 20" },
    ]);
  });

  it("take the sidecar's type, a summary selected from the printed description, its slug, unknown and flags", () => {
    const product = specs();

    expect(product).toMatchObject({
      slug: "tap-test-rivo-basin-mixer",
      type: { el: "Μπαταρία νιπτήρα", en: "Basin mixer" },
      summary: { el: "Μπαταρία νιπτήρα μονής λαβής.", en: "Single-lever basin mixer." },
      flags: ["The page and the sheet print different flow rates."],
    });
    expect(product.unknown).toContain("The cartridge is not printed.");
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("show only the images of the kinds the sidecar names", () => {
    expect(specs().gallery.map((image) => image.src)).toEqual(["/media/tap-test/tap-test-rivo-basin-mixer/rv100.webp"]);
  });

  it.each([
    ["a printed label with no entry", edited(SPEC_SIDECAR, (s) => delete (s.products as unknown as { specs: Record<string, unknown> }).specs.EAN), /site\.json: products\.specs: no entry for the printed label "EAN" \(products\[0\]\.specs\[3\]\)/],
    ["a field the family does not have", edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { specs: Record<string, object> }).specs, { EAN: { key: "barcode" } })), /site\.json: products\.specs\["EAN"\]\.key: "barcode" is not a field of taps \(mounting, flowRate, dimensions\)/],
    ["a type the collector did not write", edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { items: Record<string, object> }).items["RV 100"]!, { type: "Kitchen mixer" })), /site\.json: products\.items\["RV 100"\]\.type: "Kitchen mixer" is not in the printed type "Basin mixer \(page label MIX\)"/],
    ["a summary sentence the description does not print", edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { items: Record<string, { summary: object }> }).items["RV 100"]!.summary, { en: "A basin mixer." })), /site\.json: products\.items\["RV 100"\]\.summary\.en: "A basin mixer\." is not a sentence of the printed description/],
    ["an item that names no product", edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { items: Record<string, object> }).items, { "RV 999": { type: "Spout" } })), /site\.json: products\.items\["RV 999"\]: no product of collected\.json has this code or name/],
  ])("refuse %s", (_, site, message) => {
    expect(() => tap(SPEC_COLLECTED, site)).toThrow(message);
  });

  it("refuse a printed description with prestige wording when the sidecar selects no summary", () => {
    const site = edited(SPEC_SIDECAR, (s) => delete (s.products as unknown as { items: Record<string, { summary?: object }> }).items["RV 100"]!.summary);

    expect(() => tap(SPEC_COLLECTED, edited(site, (s) => Object.assign(s.glossary, { "Single-lever basin mixer. A premium object for every bathroom.": "Μπαταρία." })))).toThrow(
      /collected\.json: products\[0\]\.description: "premium" describes prestige; select a summary in products\.items of data\/site\.json/,
    );
  });

  it("refuse two values for one shown label", () => {
    const site = edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { items: Record<string, { leaveOut: string[] }> }).items["RV 100"]!, { leaveOut: [] }));
    const collected = edited(SPEC_COLLECTED, (c) => (c.products[0]!.specs as unknown as object[]).push({ label: "Flow rate", value: "6 l/min" }));

    expect(() => tap(collected, site)).toThrow(/site\.json: products\[0\]\.specs: "Flow rate" shows two values: 5 l\/min, 6 l\/min/);
  });
});

describe("a product's code the collector read short", () => {
  const REASON = "The sheet's text layer gives RV 100; its rendered table prints a longer code.";
  const withCode = (code: object) => edited(SPEC_SIDECAR, (s) => Object.assign((s.products as unknown as { items: Record<string, object> }).items["RV 100"]!, { code }));

  it("is left out of the key facts, and the product's unknown gives the reason", () => {
    const product = tap(SPEC_COLLECTED, withCode({ leaveOut: REASON })).products[0]!;

    expect(product.keyFacts.map((fact) => fact.label.en)).not.toContain("Code");
    expect(product.unknown).toContain(REASON);
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("refuses a code entry for a product that prints none", () => {
    const collected = edited(SPEC_COLLECTED, (c) => Object.assign(c.products[0]!, { code: null }));
    const site = edited(withCode({ leaveOut: REASON }), (s) => {
      const items = (s.products as unknown as { items: Record<string, object> }).items;
      Object.assign(items, { [(collected.products[0] as { name: string }).name]: items["RV 100"] });
      delete items["RV 100"];
    });

    expect(() => tap(collected, site)).toThrow(/site\.json: products\.items\[".+"\]\.code: this product prints no code/);
  });
});

describe("a product's file whose collected title carries the collector's remark", () => {
  const collected = edited(FAMILY_COLLECTED, (c) => Object.assign(c.products[0]!.documents[0]!, { title: "Data sheet (same file as the catalogue)" }));

  it("is offered under the part of the title the sidecar names", () => {
    const site = edited(FAMILY_SIDECAR, (s) => Object.assign(s.products, { documentTitles: { "Data sheet (same file as the catalogue)": "Data sheet" } }));

    expect(tap(collected, site).products[0]?.downloads[0]?.label).toEqual({ el: "Τεχνικό φύλλο", en: "Data sheet" });
  });

  it("refuses a title that is not part of the collected one", () => {
    const site = edited(FAMILY_SIDECAR, (s) => Object.assign(s.products, { documentTitles: { "Data sheet (same file as the catalogue)": "Drawing" } }));

    expect(() => tap(collected, site)).toThrow(/site\.json: products\.documentTitles\["Data sheet \(same file as the catalogue\)"\]: "Drawing" is not part of the collected title/);
  });

  it("refuses a title no product file has", () => {
    const site = edited(FAMILY_SIDECAR, (s) => Object.assign(s.products, { documentTitles: { "Manual (copy)": "Manual" } }));

    expect(() => tap(FAMILY_COLLECTED, site)).toThrow(/site\.json: products\.documentTitles\["Manual \(copy\)"\]: no product file of collected\.json has this title/);
  });
});

describe("the collection's photographs", () => {
  it("may be a product's photograph of collected.json", () => {
    const site = edited(FAMILY_SIDECAR, (s) => Object.assign(s.media.card, { file: "images/rv100.jpg" }));
    const { collection, pictures } = tap(FAMILY_COLLECTED, site);

    expect(collection.media.card).toMatchObject({ src: "/media/tap-test/rivo/rv100.webp", width: 1500, height: 1500 });
    expect(pictures.map((picture) => picture.to)).toContain("/media/tap-test/rivo/rv100.webp");
  });
});

// ---------------------------------------------------------------- one collected selection, several records

describe("a sidecar that selects part of the collected products", () => {
  const collected = edited(FAMILY_COLLECTED, (c) => {
    const [first] = c.products as unknown as Record<string, unknown>[];
    c.products.push({ ...(first as object), name: "Rivo bidet mixer", code: "RV 200" } as never);
    const all = c.products as unknown as Record<string, unknown>[];
    all.forEach((product, at) => Object.assign(product, { series: at === all.length - 1 ? "ONDA" : "RIVO" }));
  });
  const select = (value: string, extra: object = {}) =>
    edited(FAMILY_SIDECAR, (s) => Object.assign(s, { select: { by: "series", value }, name: { use: value, note: "The series the products print." }, leftOut: { ...(s as { leftOut?: object }).leftOut, "products[].series": "Selects the record's products." } }, extra));

  it("makes a record of the products whose key holds the value, named by it", () => {
    const { collection, products } = tap(collected, select("ONDA"));

    expect(collection.name).toBe("ONDA");
    expect(products.map((product) => product.name)).toEqual(["Rivo bidet mixer"]);
  });

  it("keeps the products' addresses under another collection's slug when the sidecar names it", () => {
    const site = select("RIVO", {});
    Object.assign((site as unknown as { products: object }).products, { slugPrefix: "tap-test-old" });

    expect(tap(collected, site).products[0]?.slug).toMatch(/^tap-test-old-/);
  });

  it("refuses a value no product prints", () => {
    expect(() => tap(collected, select("NONE"))).toThrow(/site\.json: select: no product of collected\.json prints series "NONE"/);
  });
});

// ---------------------------------------------------------------- variants as products (4Design)

// A line prints its patterns as variants, each a name, a picture and, for some, a sheet: the sidecar makes each variant a
// product of the selected line, named as printed, with the line's printed specs, the sheet values it names (by path) and
// the sheet as its file. The collected file stays as the collector left it; every field of the line that no product
// carries is named, with its reason.
describe("variants as products", () => {
  const withVariants = edited(FAMILY_COLLECTED, (c) => {
    const line = c.products[0]! as Record<string, unknown>;
    Object.assign(line, {
      line: "Rivo",
      substrates: ["MDF"],
      sizes: [{ kind: "RIGID PANELS", size: "3000 × 600 MM" }],
      variants: [
        { name: "RIVO P10", image: "images/p10.jpg", imageWidth: 900, imageHeight: 1100, sourceUrl: "https://www.example.org/rivo", technicalSheet: "documents/p10.pdf", technicalSheetUrl: "https://www.example.org/p10.pdf", sheet: { heading: "RIVO P10", page: 3, millsSpacing: "10 mm", finishedThickness: { rigidPanel: "16 mm" }, sourceUrl: "https://www.example.org/sheet.pdf#page=3" } },
        { name: "RIVO P20", image: "images/p20.jpg", imageWidth: 900, imageHeight: 1100, sourceUrl: "https://www.example.org/rivo", technicalSheet: null, technicalSheetNote: "No link." },
      ],
    });
    c.products.splice(1, 1);
  });
  const site = (extra: object = {}) =>
    edited(FAMILY_SIDECAR, (s) =>
      Object.assign(s, {
        select: { by: "line", value: "Rivo" },
        glossary: { ...s.glossary, "Technical sheet": "Τεχνικό φύλλο" },
        variantProducts: {
          from: "variants",
          sheetSpecs: { millsSpacing: "Mills spacing", "finishedThickness.rigidPanel": "Finished thickness, rigid panel" },
          lineFields: { line: "The line is the record.", substrates: "Shown on the collection.", sizes: "Shown as a key fact.", description: "The line's description is the collection's introduction.", finishes: "x", images: "x", documents: "x" },
          variantFields: { technicalSheetNote: "The page's note that the sheet has no link." },
          unknown: ["The sheet values were read through a PDF parser."],
        },
        products: { ...s.products, specs: { ...s.products.specs, "Mills spacing": { key: "mounting" }, "Finished thickness, rigid panel": { key: "dimensions" } } },
        ...extra,
      }),
    );

  it("lets a key fact quote the line's printed size", () => {
    const quoted = edited(site(), (s) => Object.assign(s, { keyFacts: [{ label: { el: "Μεγέθη", en: "Sizes" }, value: "3000 × 600 MM" }] }));
    expect(tap(withVariants, quoted).collection.keyFacts.map((fact) => fact.label.en)).toContain("Sizes");
  });

  it("gives the record the line's own pictures and files, not its variants'", () => {
    const { collection } = tap(withVariants, site());
    expect(collection.downloads.length).toBeGreaterThan(0);
  });

  it("makes each variant a product named as printed, with its picture, its sheet values and its sheet, and the line's specs", () => {
    const { products } = tap(withVariants, site());
    expect(products.map((product) => product.name)).toEqual(["RIVO P10", "RIVO P20"]);
    const [p10, p20] = products;
    const values = (product: typeof p10) => (product?.keyFacts ?? []).map((fact) => String(fact.value).replace(new RegExp(NBSP, "g"), " "));
    expect(values(p10)).toEqual(expect.arrayContaining(["5 l/min", "10 mm", "16 mm"]));
    expect(p10?.unknown).toContain("The sheet values were read through a PDF parser.");
    expect(p10?.downloads.length).toBe(1);
    expect(values(p20)).toEqual(["5 l/min"]);
    expect(p20?.downloads).toEqual([]);
    for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it.each([
    ["a line field it neither carries nor names", { variantProducts: { from: "variants", sheetSpecs: {}, lineFields: { line: "x", sizes: "x", description: "x", finishes: "x", images: "x", documents: "x" }, variantFields: { technicalSheetNote: "x" }, unknown: [] } }, /site\.json: variantProducts\.lineFields: the line prints substrates, which no product carries/],
    ["a sheet path no variant prints", { variantProducts: { from: "variants", sheetSpecs: { millsSpacing: "Mills spacing", nothing: "Nothing" }, lineFields: { line: "x", substrates: "x", sizes: "x", description: "x", finishes: "x", images: "x", documents: "x" }, variantFields: { technicalSheetNote: "x", "sheet.finishedThickness": "x" }, unknown: [] } }, /site\.json: variantProducts\.sheetSpecs\["nothing"\]: no variant's sheet prints it/],
    ["a variant field it neither carries nor names", { variantProducts: { from: "variants", sheetSpecs: { millsSpacing: "Mills spacing" }, lineFields: { line: "x", substrates: "x", sizes: "x", description: "x", finishes: "x", images: "x", documents: "x" }, variantFields: { "sheet.finishedThickness": "x" }, unknown: [] } }, /site\.json: variantProducts\.variantFields: a variant prints technicalSheetNote, which no product carries/],
  ])("refuses %s", (_, extra, message) => {
    expect(() => tap(withVariants, site(extra))).toThrow(message);
  });
});

// ---------------------------------------------------------------- a description printed in Greek (Zebis)

// A maker that prints its descriptions in Greek and their English in its catalogue: the Greek is the summary's Greek as
// printed, and the English is the catalogue's, read from the path the sidecar names; neither is translated.
describe("a product description printed in Greek, its English in another source", () => {
  const greek = edited(FAMILY_COLLECTED, (c) => {
    Object.assign(c.products[0]!, { description: "ΒΑΣΗ ΜΕ ΣΥΡΤΑΡΙ", descriptionLang: "el", catalogueEn: { description: ["BASE WITH DRAWER", "TOP 046 WASHBASIN"] } });
    c.products.splice(1, 1);
  });
  const site = (englishDescription: string | undefined) =>
    edited(FAMILY_SIDECAR, (s) => Object.assign(s, { leftOut: { "products[].descriptionLang": "x", "products[].catalogueEn": "x" }, products: { ...s.products, ...(englishDescription === undefined ? {} : { englishDescription }) } }));

  it("shows the printed Greek and the catalogue's English, joined as printed lines", () => {
    const { products } = tap(greek, site("catalogueEn.description"));
    expect(products[0]?.summary).toEqual({ el: "ΒΑΣΗ ΜΕ ΣΥΡΤΑΡΙ", en: "BASE WITH DRAWER · TOP 046 WASHBASIN" });
  });

  it("refuses a Greek description with no English path", () => {
    expect(() => tap(greek, site(undefined))).toThrow(/site\.json: products\.englishDescription: collected\.json prints the description of "Rivo basin mixer" in Greek; name the path of its printed English/);
  });
});

// A palette that prints only codes (Zebis Smile) names each option by its code. The code is the option's name, so it is
// not repeated beside it as a note («L1013 · L1013»); any other code is.
describe("an option whose printed name is its code", () => {
  const palette = edited(FAMILY_COLLECTED, (c) => {
    c.collection.finishes = [
      { name: "L1013", code: "L1013", swatch: null, sourceUrl: "https://www.example.org/rivo" },
      { name: "Matt Black", code: "NO", swatch: null, sourceUrl: "https://www.example.org/rivo" },
    ];
    c.products[0]!.finishes = [{ name: "RV 100 CR", code: "RV 100 CR" }];
  });
  const sidecar = edited(FAMILY_SIDECAR, (s) => {
    (s as { optionImages: unknown[] }).optionImages = [];
  });

  it("states the code once, as the option's name, on the collection and on a product", () => {
    const { collection, products } = digestCollection(input(palette, sidecar, FAMILY_BRAND_SIDECAR));
    expect(collection.colours.map((option) => [option.name, option.note ?? null])).toEqual([
      ["L1013", null],
      ["Matt Black", { el: "NO", en: "NO" }],
    ]);
    expect(products[0]?.finishes.map((finish) => [finish.name, finish.note ?? null])).toEqual([["RV 100 CR", null]]);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(() => ProductSchema.parse(products[0])).not.toThrow();
  });
});
