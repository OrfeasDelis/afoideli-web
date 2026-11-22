// The digest step on a product family (taps, sanitary ware and the like): the collection's finishes become its options,
// each collected product its own product record of the collection, through the same sidecar and mapping as a tile range.
import { describe, expect, it } from "vitest";
import { CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, NBSP } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown = FAMILY_COLLECTED, site: unknown = FAMILY_SIDECAR) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

describe("a product family", () => {
  it("takes the finishes as the collection's options with their printed codes, the designer as a key fact, the catalogue as a request", () => {
    const { collection } = family();

    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(collection.colours).toEqual([
      { id: "chrome", name: "Chrome", swatch: "/media/tap-test/rivo/swatch-chrome.webp", status: "documented", note: { el: "CR", en: "CR" } },
      { id: "matt-black", name: "Matt Black", swatch: null, status: "documented", note: { el: "NO", en: "NO" } },
    ]);
    expect(collection.keyFacts).toEqual([{ label: { el: "Σχεδιαστής", en: "Designer" }, value: "Studio Test" }]);
    expect(collection.downloads).toEqual([{ label: { el: "Κατάλογος", en: "Catalogue" }, type: "PDF", sizeBytes: null, languages: [], source: "Tap Test", status: "request", file: null }]);
    expect(collection.sources).toEqual([
      { label: "Tap Test, Catalogue, catalogue (PDF)", file: `${FOLDER}/documents/rivo-catalogue.pdf`, url: "https://www.example.org/rivo.pdf", retrieved: "2026-11-15" },
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo", retrieved: "2026-11-15" },
    ]);
  });

  it("writes each product as a record of the collection, named and coded as printed, its type and summary in Greek", () => {
    const { products } = family();
    const [mixer, spout] = products;

    for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
    expect(products.map((product) => product.slug)).toEqual(["tap-test-rivo-rv-100", "tap-test-rivo-rivo-spout"]);
    expect(mixer).toMatchObject({
      name: "Rivo basin mixer",
      brand: "tap-test",
      collection: "tap-test-rivo",
      category: "taps",
      type: { el: "Μπαταρία νιπτήρα", en: "Basin mixer" },
      summary: { el: "Μπαταρία νιπτήρα μονής λαβής.", en: "Single-lever basin mixer." },
      finishes: [{ id: "chrome", name: "Chrome", swatch: "/media/tap-test/rivo/swatch-chrome.webp", status: "documented", note: { el: "RV 100 CR", en: "RV 100 CR" } }],
      keyFacts: [
        { label: { el: "Κωδικός", en: "Code" }, value: "RV 100" },
        { label: { el: "Παροχή", en: "Flow rate" }, value: `5${NBSP}l/min` },
      ],
      imageMode: "isolated",
      enquiry: { types: ["info", "showroom"] },
    });
    expect(mixer?.gallery).toEqual([
      { src: "/media/tap-test/tap-test-rivo-rv-100/rv100.webp", width: 1500, height: 1500, alt: { el: "Rivo basin mixer, μπαταρία νιπτήρα", en: "Rivo basin mixer, basin mixer" }, rights: "review" },
    ]);
    expect(mixer?.downloads).toEqual([{ label: { el: "Τεχνικό φύλλο", en: "Data sheet" }, type: "PDF", sizeBytes: null, languages: [], source: "Tap Test", status: "request", file: null }]);
    expect(mixer?.unknown).toEqual([
      "1 printed value has no label and is not shown: XX12",
      "The source prints no Greek: the Greek of this record's type, description, labels and values translates the printed English (data/site.json) and awaits the owner's review.",
    ]);
    expect(spout?.summary).toBeNull();
    expect(spout?.unknown).toContain("The maker prints no description of this product, so it has no summary line (S-03).");
    expect(spout?.media.card).toMatchObject({ src: null, width: null, height: null });
  });

  it("plans the products' pictures in a folder of their own and the finishes' swatches with the collection's", () => {
    expect(family().pictures.map((picture) => picture.to)).toEqual([
      "/media/tap-test/rivo/rivo-scene.webp",
      "/media/tap-test/rivo/swatch-chrome.webp",
      "/media/tap-test/tap-test-rivo-rv-100/rv100.webp",
    ]);
  });

  it("lists a product's uses from its printed type line, an item's own list first, and none when the sidecar gives none (S-04)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[1] ?? {}, { type: "Basin and bath spout" }));
    const site = edited(FAMILY_SIDECAR, (copy) => {
      Object.assign(copy.glossary, { "Basin and bath spout": "Στόμιο νιπτήρα και μπανιέρας" });
      Object.assign(copy.products, { uses: { "Basin mixer": ["basin"], "Basin and bath spout": ["basin"] }, items: { "Rivo spout": { use: ["basin", "bath"] } } });
    });
    const [mixer, spout] = family(collected, site).products;

    expect(mixer?.use).toEqual(["basin"]);
    expect(spout?.use).toEqual(["basin", "bath"]);
    for (const product of family().products) expect(product.use).toBeUndefined();
  });

  it("refuses a use whose word the printed type line does not hold, and a type line no product prints (S-04)", () => {
    const wrong = edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { uses: { "Basin mixer": ["basin", "shower"] } }));
    const stray = edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { uses: { "Bath mixer": ["bath"] } }));

    expect(() => family(FAMILY_COLLECTED, wrong)).toThrow(/site\.json: products\.uses\["Basin mixer"\]: the printed type "Basin mixer" names no shower/);
    expect(() => family(FAMILY_COLLECTED, stray)).toThrow(/site\.json: products\.uses\["Bath mixer"\]: no product of collected\.json prints the type "Bath mixer"/);
  });

  it("shows a code the owner confirmed against the printed sheet, citing the sheet's page and the confirmation's date (S-05)", () => {
    const confirmed = { code: "RV 100/A", document: "documents/rv100-sheet.pdf", page: "1", date: "2026-11-20" };
    const site = edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { items: { "RV 100": { code: { confirmed } } } }));
    const [mixer] = family(FAMILY_COLLECTED, site).products;

    expect(() => ProductSchema.parse(mixer)).not.toThrow();
    expect(mixer?.keyFacts[0]).toEqual({ label: { el: "Κωδικός", en: "Code" }, value: "RV 100/A" });
    expect(mixer?.sources).toContainEqual({
      label: "The owner's confirmation of the code RV 100/A against the printed sheet «Data sheet», on 2026-11-20",
      file: `${FOLDER}/documents/rv100-sheet.pdf`,
      page: "1",
    });
  });

  it("refuses a confirmed code whose sheet is not one of the product's printed files, or whose date is not a date (S-05)", () => {
    const confirm = (extra: object) =>
      edited(FAMILY_SIDECAR, (copy) =>
        Object.assign(copy.products, { items: { "RV 100": { code: { confirmed: { code: "RV 100", document: "documents/rv100-sheet.pdf", page: "1", date: "2026-11-20", ...extra } } } } }),
      );

    expect(() => family(FAMILY_COLLECTED, confirm({ document: "documents/other.pdf" }))).toThrow(
      /site\.json: products\.items\["RV 100"\]\.code\.confirmed\.document: "documents\/other\.pdf" is not a printed file of this product \(documents\/rv100-sheet\.pdf\)/,
    );
    expect(() => family(FAMILY_COLLECTED, confirm({ date: "20 November" }))).toThrow(/date/);
  });

  describe("finishes printed in a collected document, not on the page", () => {
    const TEXT = "Finishes  CR          NO\nchrome   matt black\n";
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      copy.collection.finishes = [];
      Object.assign(copy.products[0]?.documents[0] ?? {}, { textFile: "documents/text/rv100-sheet.txt" });
    });
    const printed = (finishes: readonly object[], document = "documents/rv100-sheet.pdf") =>
      edited(FAMILY_SIDECAR, (copy) => Object.assign(copy, { optionImages: [], printedFinishes: { document, page: "PDF page 1", finishes } }));
    const digest = (site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER, { "documents/text/rv100-sheet.txt": TEXT }));

    it("become the collection's options, named and coded as the document prints them, the document's page as their source", () => {
      const { collection } = digest(printed([{ code: "CR", name: "chrome" }, { code: "NO", name: "matt black" }]));

      expect(() => CollectionSchema.parse(collection)).not.toThrow();
      expect(collection.colours).toEqual([
        { id: "chrome", name: "chrome", swatch: null, status: "documented", note: { el: "CR", en: "CR" } },
        { id: "matt-black", name: "matt black", swatch: null, status: "documented", note: { el: "NO", en: "NO" } },
      ]);
      expect(collection.sources).toContainEqual({ label: "Tap Test, Data sheet (PDF): finishes", file: `${FOLDER}/documents/rv100-sheet.pdf`, page: "PDF page 1", retrieved: "2026-11-15" });
    });

    it.each([
      ["a finish the document does not print", printed([{ code: "CR", name: "polished chrome" }]), /site\.json: printedFinishes\.finishes\[0\]: "polished chrome" is not printed in documents\/rv100-sheet\.pdf/],
      ["a code the document does not print", printed([{ code: "XX", name: "chrome" }]), /site\.json: printedFinishes\.finishes\[0\]: "XX" is not printed in documents\/rv100-sheet\.pdf/],
      ["a document that is not collected, or has no text", printed([{ code: "CR", name: "chrome" }], "documents/other.pdf"), /site\.json: printedFinishes\.document: "documents\/other\.pdf" is not a collected document with extracted text/],
    ])("refuse %s", (_, site, message) => {
      expect(() => digest(site)).toThrow(message);
    });

    it("refuse a list beside the finishes collected.json prints", () => {
      const site = printed([{ code: "CR", name: "chrome" }]);
      expect(() => digestCollection(input(FAMILY_COLLECTED, site, FAMILY_BRAND_SIDECAR, FOLDER, { "documents/text/rv100-sheet.txt": TEXT }))).toThrow(
        /site\.json: printedFinishes: collected\.json prints the finishes already/,
      );
    });
  });

  it("writes its pictures cleared, naming the source, when the brand file states the maker's permission; an empty frame stays under review", () => {
    const brand = { ...FAMILY_BRAND_SIDECAR, rights: { source: "The owner's statement of 2026-11-20 (D-02, I-01)" } };
    const { collection, products } = digestCollection(input(FAMILY_COLLECTED, FAMILY_SIDECAR, brand, FOLDER));
    const [mixer, spout] = products;

    expect(collection.media.hero).toMatchObject({ rights: "cleared", rightsSource: "The owner's statement of 2026-11-20 (D-02, I-01)" });
    expect(mixer?.gallery[0]).toMatchObject({ rights: "cleared", rightsSource: "The owner's statement of 2026-11-20 (D-02, I-01)" });
    expect(spout?.media.card).toEqual({ src: null, width: null, height: null, alt: expect.anything(), rights: "review" });
    for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(family().products[0]?.gallery[0]?.rights).toBe("review");
  });

  // Round 17, wave 6: a product added after the collection was collected (Flaminia App's two seats) dates its page by the
  // day its own page was read.
  it("dates a product's page by the day it was read when collected.json gives it, else by the collection's", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[1] ?? {}, { retrieved: "2026-11-22" }));
    const [mixer, spout] = family(collected).products;
    expect(mixer?.sources).toEqual([{ label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" }]);
    expect(spout?.sources).toEqual([{ label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/spout", retrieved: "2026-11-22" }]);
  });

  it("refuses a product's date that is not a date", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[1] ?? {}, { retrieved: "22/11/2026" }));
    expect(() => family(collected)).toThrow(/collected\.json: products\[1\]\.retrieved: must be a date written YYYY-MM-DD/u);
  });

  // Round 17, wave 6: the owner answered on 2026-11-22 that drawings cut from the makers' data sheets are covered by his
  // statement; the brand file of a maker whose drawings are shown says so (rights.drawings), and such a drawing names it.
  describe("a drawing cut from a data sheet", () => {
    const STATEMENT = "The owner's statement of 2026-11-20 (D-02, I-01)";
    const DRAWINGS = "The owner's statement of 2026-11-20, as he extended it on 2026-11-22 to drawings cut from data sheets";
    const cut = (where: object) => edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[0]?.images[0] ?? {}, { kind: "drawing", ...where }));
    const digestWith = (collected: unknown, rights: object) => digestCollection(input(collected, FAMILY_SIDECAR, { ...FAMILY_BRAND_SIDECAR, rights }, FOLDER));

    it.each([
      ["read from a collected document", { sourceUrl: "documents/rv100-sheet.pdf#page=1" }],
      ["read from the maker's PDF on its site", { url: "https://www.example.org/rv100-sheet.pdf" }],
    ])("is cleared under the owner's word on such drawings when it is %s, the photographs under his statement", (_, where) => {
      const { collection, products } = digestWith(cut(where), { source: STATEMENT, drawings: DRAWINGS });
      expect(products[0]?.gallery[0]).toMatchObject({ rights: "cleared", rightsSource: DRAWINGS });
      expect(products[0]?.media.card).toMatchObject({ rights: "cleared", rightsSource: DRAWINGS });
      expect(collection.media.hero).toMatchObject({ rights: "cleared", rightsSource: STATEMENT });
      for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
    });

    it("stays under review where the brand file states the statement alone", () => {
      const { collection, products } = digestWith(cut({ sourceUrl: "documents/rv100-sheet.pdf#page=1" }), { source: STATEMENT });
      expect(products[0]?.gallery[0]).toEqual(expect.objectContaining({ rights: "review" }));
      expect(products[0]?.gallery[0]).not.toHaveProperty("rightsSource");
      expect(collection.media.hero).toMatchObject({ rights: "cleared", rightsSource: STATEMENT });
    });

    it("is not a drawing the maker serves as a picture of its site, which the statement covers", () => {
      const { products } = digestWith(cut({ url: "https://www.example.org/rv100-drawing.png", sourceUrl: "https://www.example.org/rivo" }), { source: STATEMENT, drawings: DRAWINGS });
      expect(products[0]?.gallery[0]).toMatchObject({ rights: "cleared", rightsSource: STATEMENT });
    });
  });

  it("says in its alt text that a picture of kind «drawing» is the product's dimensioned drawing", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[0]?.images[0] ?? {}, { kind: "drawing" }));
    const [mixer] = family(collected).products;

    expect(mixer?.gallery[0]?.alt).toEqual({ el: "Rivo basin mixer, μπαταρία νιπτήρα: διαστασιολογημένο σχέδιο", en: "Rivo basin mixer, basin mixer: dimensioned drawing" });
  });

  describe("the parts of a combined finish (q-axis-names)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) =>
      Object.assign(copy.products[0] ?? {}, { finishes: [{ name: "Chrome / Lever A", code: "A1" }, { name: "Matt Black / Lever B", code: "A2" }] }),
    );
    const named = (names: readonly object[]) =>
      edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { items: { "RV 100": { finishParts: { names, proof: "The type line prints «Basin mixer»; the description «Single-lever»." } } } }));

    it("are the names the sidecar gives, each a word the product's own text prints, in the order of the finish's parts", () => {
      const [mixer, spout] = family(collected, named([{ el: "Νιπτήρας", en: "Basin" }, { el: "Λαβή", en: "Lever" }])).products;
      expect(mixer?.finishParts).toEqual([{ el: "Νιπτήρας", en: "Basin" }, { el: "Λαβή", en: "Lever" }]);
      expect(spout?.finishParts).toBeUndefined();
      expect(family(collected).products[0]?.finishParts).toBeUndefined();
    });

    it.each([
      ["a name the product's text does not print", [{ el: "Γυαλί", en: "Glass" }, { el: "Λαβή", en: "Lever" }], /products\.items\["RV 100"\]\.finishParts\.names\[0\]: "Glass" is printed nowhere in this product's type, description or spec labels/],
      ["a count that is not the number of parts", [{ el: "Λαβή", en: "Lever" }], /products\.items\["RV 100"\]\.finishParts\.names: 1 name for finishes of 2 parts/],
    ])("refuse %s", (_, names, message) => {
      expect(() => family(collected, named(names))).toThrow(message);
    });
  });

  describe("what the sidecar says of a product's pictures and companions (round 17, wave 4)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      (copy.products[0]?.images as object[] | undefined)?.push({ file: "images/rv100-b.jpg", url: null, pageUrl: null, kind: "product", caption: null, width: 1000, height: 1500 });
    });
    const site = (item: object, spout: object = {}) =>
      edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { items: { "RV 100": item, "Rivo spout": spout } }));

    it("gives a picture the alt text the sidecar writes for it, and a product its own image mode", () => {
      const alt = { el: "Η μπαταρία σε κοντινό πλάνο", en: "The mixer in close-up" };
      const [mixer, spout] = family(collected, site({ alts: { "images/rv100-b.jpg": alt }, imageMode: "context" })).products;
      expect(mixer?.gallery.map((image) => image.alt)).toEqual([{ el: "Rivo basin mixer, μπαταρία νιπτήρα", en: "Rivo basin mixer, basin mixer" }, alt]);
      expect(mixer?.imageMode).toBe("context");
      expect(spout?.imageMode).toBe("isolated");
    });

    it("ties a finish to its own picture, and refuses a finish or a picture the product does not have", () => {
      const tie = (finish: string, image: string) => site({ finishImages: [{ finish, image, proof: "The photograph's page names the finish." }] });
      expect(family(collected, tie("Chrome", "images/rv100-b.jpg")).products[0]?.finishes[0]).toMatchObject({ name: "Chrome", image: 1 });
      expect(() => family(collected, tie("Gold", "images/rv100-b.jpg"))).toThrow(/products\.items\["RV 100"\]\.finishImages\[0\]\.finish: "Gold" is not a finish of this product/);
      expect(() => family(collected, tie("Chrome", "images/other.jpg"))).toThrow(/products\.items\["RV 100"\]\.finishImages\[0\]\.image: "images\/other\.jpg" is not a picture this product shows/);
    });

    it("keeps off a product's pictures one the sidecar has seen not to show it, the reason in its unknown (round 17, wave 5)", () => {
      const note = "The picture the maker's data gives this product shows another product; it is not shown.";
      const digest = family(collected, site({ untied: [{ image: "images/rv100-b.jpg", note }] }));
      const [mixer] = digest.products;
      expect(mixer?.gallery.map((image) => image.src)).toEqual(["/media/tap-test/tap-test-rivo-rv-100/rv100.webp"]);
      expect(mixer?.unknown).toContain(note);
      expect(digest.pictures.map((picture) => picture.to)).not.toContain("/media/tap-test/tap-test-rivo-rv-100/rv100-b.webp");
      expect(() => ProductSchema.parse(mixer)).not.toThrow();
    });

    it("refuses to keep off a picture the product does not have, and to tie or show one it keeps off", () => {
      const off = { untied: [{ image: "images/rv100-b.jpg", note: "It shows another product." }] };
      expect(() => family(collected, site({ untied: [{ image: "images/other.jpg", note: "It shows another product." }] }))).toThrow(
        /products\.items\["RV 100"\]\.untied\[0\]\.image: "images\/other\.jpg" is not a picture of this product/,
      );
      expect(() => family(collected, site({ ...off, finishImages: [{ finish: "Chrome", image: "images/rv100-b.jpg", proof: "The page names the finish." }] }))).toThrow(
        /products\.items\["RV 100"\]\.finishImages\[0\]\.image: "images\/rv100-b\.jpg" is not a picture this product shows/,
      );
      expect(() => family(collected, site({ ...off, card: "images/rv100-b.jpg" }))).toThrow(/products\.items\["RV 100"\]\.card: "images\/rv100-b\.jpg" is not a photograph this product shows/);
    });

    it("gives a product's finishes no swatch of the collection's options where the sidecar says they are its own (round 17, wave 5)", () => {
      const own = "Its finishes are its own colours, named like the collection's options but not them.";
      const [mixer] = family(collected, site({ ownFinishes: own })).products;
      expect(mixer?.finishes[0]).toMatchObject({ name: "Chrome", swatch: null, status: "documented" });
      expect(family(collected).products[0]?.finishes[0]?.swatch).toBe("/media/tap-test/rivo/swatch-chrome.webp");
      expect(() => ProductSchema.parse(mixer)).not.toThrow();
    });

    it("refuses own finishes for a product none of whose finishes is named like an option with a picture", () => {
      expect(() => family(collected, site({}, { ownFinishes: "Its finishes are its own." }))).toThrow(
        /products\.items\["Rivo spout"\]\.ownFinishes: no finish of this product is named like an option of the collection with a picture/,
      );
    });

    it("lists the products a source says go with it as related, each way the sidecar states, and refuses one the collection lacks", () => {
      const proof = "The data sheet's page for the mixer lists the spout.";
      const [mixer, spout] = family(collected, site({ related: [{ product: "Rivo spout", proof }] }, { related: [{ product: "RV 100", proof }] })).products;
      expect(mixer?.related).toEqual([{ type: "product", id: "tap-test-rivo-rivo-spout" }]);
      expect(spout?.related).toEqual([{ type: "product", id: "tap-test-rivo-rv-100" }]);
      expect(family(collected).products[0]).not.toHaveProperty("related");
      expect(() => family(collected, site({ related: [{ product: "Rivo bidet", proof }] }))).toThrow(/products\.items\["RV 100"\]\.related\[0\]\.product: no product of collected\.json has the code or name "Rivo bidet"/);
    });
  });

  it("refuses a product type with no Greek, naming it", () => {
    const glossary = Object.fromEntries(Object.entries(FAMILY_SIDECAR.glossary).filter(([english]) => english !== "Spout"));

    expect(() => family(FAMILY_COLLECTED, { ...FAMILY_SIDECAR, glossary })).toThrow(/site\.json: glossary: no Greek for "Spout"/);
  });

  it("refuses products without a sidecar's image mode", () => {
    const site = Object.fromEntries(Object.entries(FAMILY_SIDECAR).filter(([key]) => key !== "products"));

    expect(() => family(FAMILY_COLLECTED, site)).toThrow(/site\.json: products: collected\.json holds 2 products; give products\.imageMode/);
  });
});
