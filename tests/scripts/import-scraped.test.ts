import { describe, expect, it } from "vitest";
import { BrandSchema, CollectionSchema, ProductSchema } from "../../lib/content/schemas/records.ts";
import { FANTINI_NOSTROMO } from "../../scripts/lib/scraped/fantini-nostromo.ts";
import { mapBrand, mapCollection, mapProduct } from "../../scripts/lib/scraped/map-record.ts";
import { planMedia } from "../../scripts/lib/scraped/media-plan.ts";
import type { ScrapedBrand, ScrapedCollection, ScrapedFinish, ScrapedProduct, SpecLabels } from "../../scripts/lib/scraped/types.ts";
import { decimalComma, fitInside, lowerFirst, nbsp, staleSlugs, translate } from "../../scripts/lib/scraped/translate.ts";

const FOLDER = "scraping/FANTINI/NOSTROMO";
const NBSP = " ";

const LABELS: SpecLabels = {
  mounting: { el: "Τοποθέτηση", en: "Mounting" },
  holes: { el: "Οπές", en: "Holes" },
  spoutProjection: { el: "Προβολή στομίου", en: "Spout projection" },
  spoutHeight: { el: "Ύψος στομίου", en: "Spout height" },
  handle: { el: "Χειρολαβή", en: "Handle" },
  cartridge: { el: "Φυσίγγιο", en: "Cartridge" },
  flowRestrictor: { el: "Περιοριστής παροχής", en: "Flow restrictor" },
  waste: { el: "Βαλβίδα εκκένωσης", en: "Waste" },
  supply: { el: "Σωληνώσεις παροχής", en: "Supply lines" },
  material: { el: "Υλικό", en: "Material" },
  hoseLength: { el: "Μήκος εύκαμπτου σωλήνα", en: "Flexible hose length" },
  connections: { el: "Συνδέσεις", en: "Connections" },
};

const finish = (over: Partial<ScrapedFinish> = {}): ScrapedFinish => ({
  id: "chrome",
  name: "Chrome",
  code: "50 02 E904WF",
  optionCode: "02",
  baseMaterial: "BRASS",
  swatchFile: "images/finishes/FINITURA_02_68489301a57.jpg",
  imageFile: "images/products/5002e904wf-main.jpg",
  status: "documented",
  ...over,
});

const source = { label: "Fantini Rubinetti, website", url: "https://www.fantini.it/en-ww/product/31-240-5002e904wf", file: "raw/pages/31-240-5002e904wf.html", page: "Taps", retrieved: "2026-10-07" };

const product = (over: Partial<ScrapedProduct> = {}): ScrapedProduct => ({
  id: "fantini-nostromo-5002e904wf",
  slug: "fantini-nostromo-5002e904wf",
  status: "review",
  category: "taps",
  brand: "fantini",
  collection: "fantini-nostromo",
  name: "5002E904WF",
  code: "5002E904WF",
  designer: "Davide Mercatali",
  type: { en: "Single-hole washbasin mixer", el: null },
  summary: null,
  printedDescription: "Single-hole washbasin mixer, spout projection 11,5 cm.",
  specs: {
    mounting: "Deck-mount",
    holes: "Single-hole",
    spoutProjection: "11,5 cm",
    spoutHeight: null,
    handle: "CYLINDRICAL handle",
    cartridge: "Traditional cartridge",
    flowRestrictor: "5 l/min at 3 bar",
    waste: "WITHOUT WASTE",
    supply: "flexible supply lines",
    material: null,
    hoseLength: null,
    connections: null,
  },
  features: ["Integrated aerator", "Traditional cartridge"],
  components: [],
  finishes: [finish(), finish({ id: "matt-black", name: "Matt Black", code: "50 13 E904WF", optionCode: "13", swatchFile: "images/finishes/FINITURA_13_684888ea9cc.jpg", imageFile: null })],
  technical: {
    columns: ["0.5", "1"],
    source: "Fantini product details sheet ENG_NOSTROMO_E904WF_1775896028.pdf: pressure (bar) in the header, flow rate (l/min) in the row",
    rows: [{ label: "Flow rate (l/min) at pressure (bar)", norm: null, values: ["2.84", "3.96"] }],
  },
  images: [{ file: "images/products/5002e904wf-main.jpg", role: "product", caption: null, width: 3840, height: 3840, rights: "review" }],
  downloads: [
    { kind: "technical-drawing", label: "Technical design", type: "PDF", url: "https://example.com/a.pdf", file: "documents/products/x/a.pdf", sizeBytes: 45683, languages: [] },
    { kind: "cad-2d", label: "CAD 2d", type: "ZIP", url: "https://example.com/b.zip", file: null, sizeBytes: null, languages: [] },
  ],
  sources: [source],
  unknown: ["Weight is not printed on the article's datasheet"],
  flags: [],
  retrieved: "2026-10-07",
  ...over,
});

const brand: ScrapedBrand = {
  id: "fantini",
  slug: "fantini",
  status: "review",
  name: "Fantini",
  legal: "Fratelli Fantini Spa",
  website: "https://www.fantini.it",
  sources: [{ label: "Fantini Rubinetti, website", url: "https://www.fantini.it", file: null, page: null, retrieved: "2026-10-07" }],
  unknown: ["The brand description is not collected"],
  flags: [],
};

const collection: ScrapedCollection = {
  id: "fantini-nostromo",
  slug: "fantini-nostromo",
  status: "review",
  category: "taps",
  sub: "fantini",
  brand: "fantini",
  name: "Nostromo",
  designer: "Matteo Thun & Antonio Rodriguez",
  colours: [
    finish({ code: null, imageFile: null }),
    finish({ id: "brushed-stainless-steel", name: "Brushed Stainless Steel", code: null, optionCode: "93", baseMaterial: "STAINLESS STEEL AISI 316/316 L", swatchFile: "images/finishes/FINITURA_93_684912cc344.jpg", imageFile: null }),
  ],
  downloads: [{ kind: "catalogue", label: "Catalogue", type: "PDF", url: "https://example.com/c.pdf", file: null, sizeBytes: 3664356, languages: [] }],
  sources: [{ ...source, page: "Nostromo series: concept" }],
  unknown: ["Nostromo Small is a separate series"],
  flags: [],
};

const context = { copy: FANTINI_NOSTROMO, folder: FOLDER, brandLegal: "Fratelli Fantini Spa", specLabels: LABELS };

describe("translate helpers", () => {
  it("translates an exact string, then a pattern, and names what is missing", () => {
    const table = { exact: { Chrome: "Χρώμιο" }, patterns: [[/^h\. (.+)$/, (m: RegExpExecArray) => `ύψος ${m[1]}`] as const] };
    expect(translate(table, "Chrome", "finish")).toBe("Χρώμιο");
    expect(translate(table, "h. 28 cm", "feature")).toBe("ύψος 28 cm");
    expect(() => translate(table, "Unknown", "feature")).toThrow(/feature.*Unknown/);
  });

  it("puts a non-breaking space between a number and its unit, and only there", () => {
    expect(nbsp("11,5 cm")).toBe(`11,5${NBSP}cm`);
    expect(nbsp("5 l/min at 3 bar")).toBe(`5${NBSP}l/min at 3${NBSP}bar`);
    expect(nbsp("Single-hole")).toBe("Single-hole");
  });

  it("writes the Greek decimal comma", () => {
    expect(decimalComma("2.84")).toBe("2,84");
    expect(decimalComma("0.5")).toBe("0,5");
    expect(decimalComma("5")).toBe("5");
  });

  it("lowers the first letter, and scales a picture to fit its longest side without enlarging", () => {
    expect(lowerFirst("Μπαταρία")).toBe("μπαταρία");
    expect(fitInside(3840, 3840, 1200)).toEqual({ width: 1200, height: 1200 });
    expect(fitInside(1417, 1417, 1200)).toEqual({ width: 1200, height: 1200 });
    expect(fitInside(800, 600, 1200)).toEqual({ width: 800, height: 600 });
    expect(fitInside(2000, 1000, 1200)).toEqual({ width: 1200, height: 600 });
  });

  it("names the product records a rerun no longer produces", () => {
    expect(staleSlugs(["fantini-nostromo-a", "fantini-nostromo-b", "fantini-other-c", "zucchetti-x"], "fantini-nostromo", ["fantini-nostromo-a"])).toEqual(["fantini-nostromo-b"]);
  });
});

describe("mapBrand", () => {
  it("writes a review record with the printed legal name, website and sources, and the Greek and English summary", () => {
    const record = mapBrand(brand, context);
    expect(BrandSchema.parse(record)).toBeTruthy();
    expect(record).toMatchObject({ id: "fantini", slug: "fantini", status: "review", name: "Fantini", legal: "Fratelli Fantini Spa", website: "https://www.fantini.it" });
    expect(record.summary.el).not.toBe("");
    expect(record.sources[0]).toEqual({ label: "Fantini Rubinetti, website", file: null, url: "https://www.fantini.it", retrieved: "2026-10-07" });
    expect(record.unknown).toEqual(["The brand description is not collected"]);
    expect("flags" in record).toBe(false);
  });

  it("carries flags over and keeps the record in review", () => {
    const record = mapBrand({ ...brand, status: "placeholder", flags: ["The legal name differs between two sources"] }, context);
    expect(record.flags).toEqual(["The legal name differs between two sources"]);
    expect(record.status).toBe("review");
  });
});

describe("mapCollection", () => {
  const record = mapCollection(collection, context);

  it("validates against the site schema and keeps review status", () => {
    expect(CollectionSchema.parse(record)).toBeTruthy();
    expect(record.status).toBe("review");
    expect(record).toMatchObject({ id: "fantini-nostromo", brand: "fantini", category: "taps", sub: "fantini", name: "Nostromo" });
  });

  it("lists the finishes as colours, named as the supplier writes them, with a swatch path and its status", () => {
    expect(record.colours).toEqual([
      { id: "chrome", name: "Chrome", swatch: "/media/fantini/finishes/02-chrome.webp", status: "documented" },
      { id: "brushed-stainless-steel", name: "Brushed Stainless Steel", swatch: "/media/fantini/finishes/93-brushed-stainless-steel.webp", status: "documented" },
    ]);
  });

  it("gives the card and the hero their own paths and sizes, with alt text in both languages and review rights", () => {
    expect(record.media.card).toMatchObject({ src: "/media/fantini/nostromo/card.webp", width: 1200, height: 1000, rights: "review" });
    expect(record.media.hero).toMatchObject({ src: "/media/fantini/nostromo/hero.webp", width: 2400, height: 1200, rights: "review" });
    expect(record.media.card.alt.el).toMatch(/Nostromo/);
    expect(record.media.hero?.alt.en).toMatch(/Nostromo/);
  });

  it("names the designer, the materials and the finish count as key facts, and holds the downloads as requests", () => {
    expect(record.keyFacts.map((row) => row.label.en)).toEqual(["Designer", "Material", "Finishes"]);
    expect(record.keyFacts[0]?.value).toBe("Matteo Thun & Antonio Rodriguez");
    expect(record.keyFacts[2]?.value).toBe("2");
    expect(record.downloads).toEqual([
      { label: { el: "Κατάλογος", en: "Catalogue" }, type: "PDF", sizeBytes: null, languages: [], source: "Fratelli Fantini Spa", status: "request", file: null },
    ]);
  });

  it("never carries the price-list note into the facts", () => {
    expect(JSON.stringify(record.facts)).not.toMatch(/pricelist|τιμοκατάλογο/i);
  });
});

describe("mapProduct", () => {
  const record = mapProduct(product(), context);

  it("validates against the site schema, in review, as an isolated product of the collection", () => {
    expect(ProductSchema.parse(record)).toBeTruthy();
    expect(record).toMatchObject({ id: "fantini-nostromo-5002e904wf", status: "review", brand: "fantini", collection: "fantini-nostromo", category: "taps", name: "5002E904WF", imageMode: "isolated" });
    expect(record.enquiry).toEqual({ types: ["info", "showroom"] });
  });

  it("translates the type and the printed description, and keeps the printed number", () => {
    expect(record.type).toEqual({ el: "Μπαταρία νιπτήρα μίας οπής", en: "Single-hole washbasin mixer" });
    expect(record.summary).toEqual({ el: `Μπαταρία νιπτήρα μίας οπής, προβολή στομίου 11,5${NBSP}cm.`, en: `Single-hole washbasin mixer, spout projection 11,5${NBSP}cm.` });
  });

  it("writes no summary, and says why, when the supplier prints no description (S-03)", () => {
    const bare = mapProduct(product({ printedDescription: null }), context);
    expect(bare.summary).toBeNull();
    expect(bare.unknown).toContain("The maker prints no description of this product, so it has no summary line (S-03).");
  });

  it("makes a key fact of the designer and of every spec the source states, and none for a null spec", () => {
    const labels = record.keyFacts.map((row) => row.label.en);
    expect(labels).toEqual(["Designer", "Mounting", "Holes", "Spout projection", "Handle", "Cartridge", "Flow restrictor", "Waste", "Supply lines"]);
    expect(record.keyFacts[1]?.value).toEqual({ el: "Επιτραπέζια", en: "Deck-mount" });
    expect(record.keyFacts.find((row) => row.label.en === "Flow restrictor")?.value).toEqual({ el: `5${NBSP}l/min στα 3${NBSP}bar`, en: `5${NBSP}l/min at 3${NBSP}bar` });
  });

  it("does not repeat a feature that a key fact already states", () => {
    expect(record.features).toEqual([{ el: "Ενσωματωμένο αερατέρ", en: "Integrated aerator" }]);
  });

  it("does not repeat the designer as a feature either", () => {
    const named = mapProduct(product({ designer: "967arch", features: ["Design 967arch", "Integrated aerator"] }), context);
    expect(named.features).toEqual([{ el: "Ενσωματωμένο αερατέρ", en: "Integrated aerator" }]);
  });

  it("lists only the finishes the record documents, each with its article code and the photograph that shows it", () => {
    expect(record.finishes).toEqual([
      { id: "chrome", name: "Chrome", swatch: "/media/fantini/finishes/02-chrome.webp", status: "documented", note: { el: "50 02 E904WF", en: "50 02 E904WF" }, image: 0 },
      { id: "matt-black", name: "Matt Black", swatch: "/media/fantini/finishes/13-matt-black.webp", status: "documented", note: { el: "50 13 E904WF", en: "50 13 E904WF" } },
    ]);
  });

  it("describes the photograph by product, type and the finish it shows, and uses it for the card", () => {
    expect(record.gallery).toHaveLength(1);
    expect(record.gallery[0]).toEqual({
      src: "/media/fantini/fantini-nostromo-5002e904wf/5002e904wf-main.webp",
      width: 1200,
      height: 1200,
      alt: { el: "5002E904WF, μπαταρία νιπτήρα μίας οπής, φινίρισμα Chrome", en: "5002E904WF, single-hole washbasin mixer, Chrome finish" },
      caption: { el: "50 02 E904WF: Chrome", en: "50 02 E904WF: Chrome" },
      rights: "review",
    });
    expect(record.media.card).toEqual({ src: record.gallery[0]?.src, width: 1200, height: 1200, alt: record.gallery[0]?.alt, rights: "review" });
  });

  it("leaves the finish out of the alt text when no finish is shown", () => {
    const plain = mapProduct(product({ finishes: [finish({ imageFile: null })] }), context);
    expect(plain.gallery[0]?.alt.en).toBe("5002E904WF, single-hole washbasin mixer");
    expect(plain.gallery[0]?.caption).toBeUndefined();
  });

  it("holds every download as a request with no file and no size", () => {
    expect(record.downloads).toEqual([
      { label: { el: "Τεχνικό σχέδιο", en: "Technical design" }, type: "PDF", sizeBytes: null, languages: [], source: "Fratelli Fantini Spa", status: "request", file: null },
      { label: { el: "CAD 2D", en: "CAD 2d" }, type: "ZIP", sizeBytes: null, languages: [], source: "Fratelli Fantini Spa", status: "request", file: null },
    ]);
  });

  it("keeps the flow table as printed, with the Greek decimal comma in the Greek values, and no norm where the sheet prints none", () => {
    expect(record.technical).toEqual({
      columns: ["0,5", "1"],
      source: {
        el: "Φύλλο στοιχείων προϊόντος Fantini ENG_NOSTROMO_E904WF_1775896028.pdf: η πίεση (bar) στην επικεφαλίδα, η παροχή (l/min) στη γραμμή",
        en: "Fantini product details sheet ENG_NOSTROMO_E904WF_1775896028.pdf: pressure (bar) in the header, flow rate (l/min) in the row",
      },
      rows: [{ label: { el: "Παροχή (l/min) ανά πίεση (bar)", en: "Flow rate (l/min) at pressure (bar)" }, norm: "", values: [{ el: "2,84", en: "2.84" }, { el: "3,96", en: "3.96" }] }],
    });
    const printed = { ...product().technical!, rows: [{ label: "Flow rate (l/min) at pressure (bar)", norm: "EN 200", values: ["2.84"] }] };
    expect(mapProduct(product({ technical: printed }), context).technical?.rows[0]?.norm).toBe("EN 200");
  });

  it("carries unknown and the source with its local file path, and omits technical when the sheet prints none", () => {
    expect(record.unknown).toEqual(["Weight is not printed on the article's datasheet"]);
    expect(record.sources[0]).toEqual({ label: source.label, file: `${FOLDER}/raw/pages/31-240-5002e904wf.html`, url: source.url, page: "Taps", retrieved: "2026-10-07" });
    expect("technical" in mapProduct(product({ technical: null }), context)).toBe(false);
  });

  it("holds the two pieces of a kit as what the article includes", () => {
    const kit = mapProduct(
      product({
        components: [
          { code: "5002E010B", role: "External piece", note: null },
          { code: "4400M111A", role: "Built-in piece", note: "The datasheet prints this code as \"44 00 M111A\"" },
        ],
      }),
      context,
    );
    expect(ProductSchema.parse(kit)).toBeTruthy();
    expect(kit.scope).toEqual({
      included: [
        { el: "Εξωτερικό τμήμα: 5002E010B", en: "External piece: 5002E010B" },
        { el: "Εντοιχιζόμενο τμήμα: 4400M111A", en: "Built-in piece: 4400M111A" },
      ],
      separate: [],
      shown: [],
    });
  });

  it("carries flags over and keeps the record in review, so it cannot be published", () => {
    const flagged = mapProduct(product({ flags: ["The datasheet and the catalogue print different projections"] }), context);
    expect(flagged.flags).toEqual(["The datasheet and the catalogue print different projections"]);
    expect(flagged.status).toBe("review");
  });

  it("stops on a printed word it has no Greek for, instead of guessing", () => {
    expect(() => mapProduct(product({ type: { en: "Bath filler", el: null } }), context)).toThrow(/Bath filler/);
    expect(() => mapProduct(product({ features: ["Gold plated"] }), context)).toThrow(/Gold plated/);
  });

  it("stops when the product has no photograph", () => {
    expect(() => mapProduct(product({ images: [] }), context)).toThrow(/photograph/);
  });

  it("is deterministic: the same record maps to the same JSON", () => {
    expect(JSON.stringify(mapProduct(product(), context))).toBe(JSON.stringify(mapProduct(product(), context)));
  });

  it("writes a plus sign in a code as a hyphen in a file name", () => {
    const kit = mapProduct(product({ slug: "fantini-nostromo-a-b", images: [{ file: "images/products/5002e010b+4400m111a-main.jpg", role: "product", caption: null, width: 3840, height: 3840, rights: "review" }], finishes: [finish({ imageFile: "images/products/5002e010b+4400m111a-main.jpg" })] }), context);
    expect(kit.gallery[0]?.src).toBe("/media/fantini/fantini-nostromo-a-b/5002e010b-4400m111a-main.webp");
  });
});

describe("planMedia", () => {
  const jobs = planMedia(collection, [product(), product({ slug: "fantini-nostromo-other", name: "OTHER", images: [{ file: "images/products/other-main.jpg", role: "product", caption: null, width: 3840, height: 3840, rights: "review" }] })], FANTINI_NOSTROMO);

  it("lists the card and hero covers, each swatch once, and every product photograph fitted inside", () => {
    expect(jobs.map((job) => job.to)).toEqual([
      "/media/fantini/finishes/02-chrome.webp",
      "/media/fantini/finishes/13-matt-black.webp",
      "/media/fantini/finishes/93-brushed-stainless-steel.webp",
      "/media/fantini/fantini-nostromo-5002e904wf/5002e904wf-main.webp",
      "/media/fantini/fantini-nostromo-other/other-main.webp",
      "/media/fantini/nostromo/card.webp",
      "/media/fantini/nostromo/hero.webp",
    ].sort((a, b) => a.localeCompare(b)));
    expect(jobs.find((job) => job.to.endsWith("hero.webp"))).toMatchObject({ fit: "cover", width: 2400, height: 1200 });
    expect(jobs.find((job) => job.to.endsWith("02-chrome.webp"))).toMatchObject({ fit: "cover", width: 300, height: 300 });
    expect(jobs.find((job) => job.to.endsWith("other-main.webp"))).toMatchObject({ fit: "inside", width: 1200 });
  });

  it("stops when two different files would be written to one target", () => {
    const clash = product({ finishes: [finish({ swatchFile: "images/finishes/another-chrome.jpg", imageFile: null })] });
    expect(() => planMedia(collection, [clash], FANTINI_NOSTROMO)).toThrow(/both/);
  });
});

describe("the Fantini Nostromo wording", () => {
  it("holds no prestige wording", () => {
    const wording = JSON.stringify(FANTINI_NOSTROMO);
    expect(wording).not.toMatch(/premium|luxury|exclusive|πολυτελ|αποκλειστικ/i);
  });
});
