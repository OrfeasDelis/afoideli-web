// What the second code review of the Fima import found the digest still let through, each now refused or right: a
// shown fact with a figure and a unit printed on a page the product does not cite (cites.ts compares printed texts);
// a withheld feature's words reaching the page through a part sold separately, a spacing variant («160mm»), the type
// line or a key fact (product-extras.ts); the collection's source line giving a page to a document a cite does not
// name (digest.ts); one document listed twice taken for two; a part's own keys unread by leftOut; parts printed twice
// with other white space, or printed in a shown feature; a product typed like a property every object inherits. Every
// value here is invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown = FAMILY_SIDECAR) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const collectionOf = (copy: unknown): Loose => (copy as { collection: Loose }).collection;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;
const glossed = (site: unknown, words: Record<string, string>) =>
  edited(site, (copy) => {
    Object.assign((copy as { glossary: Loose }).glossary, words);
  });
const opting = (site: unknown, keys: readonly ("features" | "separate")[]) =>
  edited(site, (copy) => {
    for (const key of keys) productsOf(copy)[key] = true;
  });

const PAGE = "https://www.example.org/rivo/rv100";
const LIST = { file: null, url: null, title: "LISTINO 2026.pdf", kind: "price list", pages: 40, textFile: null, retrieved: "2026-12-01" };

describe("a shown feature or part with a figure and a unit, printed on a page the product does not cite (M1)", () => {
  const citing = (mutate: (mixer: Loose) => void) =>
    edited(FAMILY_COLLECTED, (copy) => {
      const mixer = firstProduct(copy);
      mixer.cites = ["rv100-sheet.pdf#page=1"];
      mixer.specs = [{ label: "Flow rate", value: "5 l/min", sourceUrl: "rv100-sheet.pdf#page=1" }];
      mutate(mixer);
    });

  it("refuses a part «Extension 160 mm» (P3a)", () => {
    const collected = citing((mixer) => {
      mixer.separate = [{ text: "Extension 160 mm: RE 160", sourceUrl: "rv100-sheet.pdf#page=2" }];
    });
    const site = glossed(opting(FAMILY_SIDECAR, ["separate"]), { "Extension 160 mm: RE 160": "Προέκταση 160 mm: RE 160" });
    expect(() => family(collected, site)).toThrow(/collected\.json: products\[0\]\.separate\[0\]\.sourceUrl: "rv100-sheet\.pdf#page=2" is shown and is not among the product's cites/u);
  });

  it("refuses a feature «spout 160 mm» (P3b)", () => {
    const collected = citing((mixer) => {
      mixer.features = [{ text: "spout 160 mm", sourceUrl: "rv100-sheet.pdf#page=2" }];
    });
    const site = glossed(opting(FAMILY_SIDECAR, ["features"]), { "spout 160 mm": "στόμιο 160 mm" });
    expect(() => family(collected, site)).toThrow(/collected\.json: products\[0\]\.features\[0\]\.sourceUrl: "rv100-sheet\.pdf#page=2" is shown and is not among the product's cites/u);
  });
});

describe("a withheld feature's words reaching the page another way (M2, L3)", () => {
  const NOTE = "The magazine prints a 150 mm spout.";
  const withholding = (site: unknown) =>
    edited(opting(site, ["features"]), (copy) => {
      productsOf(copy).items = { "RV 100": { withheldFeatures: [{ feature: "spout 160 mm", note: NOTE }] } };
    });
  const refusal = (where: string) =>
    new RegExp(`site\\.json: products\\.items\\["RV 100"\\]\\.withheldFeatures\\[0\\]\\.feature: "spout 160 mm" is withheld, but the product still shows its words in ${where}`, "u");

  it("refuses a feature printing them without the space before the unit (P2a)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      firstProduct(copy).features = ["spout 160 mm", "Spout 160mm"];
    });
    expect(() => family(collected, glossed(withholding(FAMILY_SIDECAR), { "Spout 160mm": "Στόμιο 160mm" }))).toThrow(refusal('its feature "Spout 160mm"'));
  });

  it("refuses a part sold separately printing them (P2b)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      const mixer = firstProduct(copy);
      mixer.features = ["spout 160 mm", "Low lead"];
      mixer.separate = [{ text: "Spout 160 mm: RS 160", sourceUrl: PAGE }];
    });
    const site = glossed(opting(withholding(FAMILY_SIDECAR), ["separate"]), { "Low lead": "Χαμηλή περιεκτικότητα σε μόλυβδο", "Spout 160 mm: RS 160": "Στόμιο 160 mm: RS 160" });
    expect(() => family(collected, site)).toThrow(refusal('its part sold separately "Spout 160 mm: RS 160"'));
  });

  it("refuses the type line printing them (P2c)", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      const mixer = firstProduct(copy);
      mixer.type = "Basin mixer, spout 160 mm";
      mixer.features = ["spout 160 mm", "Low lead"];
    });
    const site = glossed(withholding(FAMILY_SIDECAR), { "Low lead": "Χαμηλή περιεκτικότητα σε μόλυβδο", "Basin mixer, spout 160 mm": "Μπαταρία νιπτήρα, στόμιο 160 mm" });
    expect(() => family(collected, site)).toThrow(refusal("its type line"));
  });

  it("refuses a key fact printing them", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      const mixer = firstProduct(copy);
      mixer.specs = [{ label: "Flow rate", value: "5 l/min, spout 160 mm" }];
      mixer.features = ["spout 160 mm"];
    });
    expect(() => family(collected, withholding(FAMILY_SIDECAR))).toThrow(refusal('its fact "Flow rate"'));
  });
});

describe("the collection's source line gives a page only to the document a cite names (M3)", () => {
  it("refuses a name two collection documents answer to (P1a)", () => {
    const twice = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      collection.documents = [...(collection.documents as unknown[]), LIST, { ...LIST, kind: "magazine", retrieved: "2026-11-20" }];
      collection.cites = ["LISTINO 2026.pdf#page=9"];
    });
    expect(() => family(twice)).toThrow(/collected\.json: collection\.cites\[0\]: two documents answer to the name LISTINO 2026\.pdf/u);
  });

  it("gives no page to a document with an address and no file, which no name finds (P1b)", () => {
    const shadow = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      collection.documents = [
        ...(collection.documents as unknown[]),
        { ...LIST, title: "listino.pdf" },
        { file: null, url: "https://www.example.org/downloads/listino.pdf", title: "Online list", kind: "price list", pages: null, textFile: null },
      ];
      collection.cites = ["listino.pdf#page=9"];
    });
    const sources = family(shadow).collection.sources;
    expect(sources.find((source) => source.label.includes("Online list"))?.page).toBeUndefined();
    expect(sources.find((source) => source.label.includes("listino.pdf"))?.page).toBe("PDF page 9");
  });
});

describe("one document listed twice, and two files of one name (L1)", () => {
  it("takes the same file listed on the product and on the collection for one document (P1c)", () => {
    const both = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      const mixer = firstProduct(copy);
      collection.documents = [...(collection.documents as unknown[]), ...(mixer.documents as unknown[])];
      mixer.specs = [{ label: "Flow rate", value: "5 l/min", sourceUrl: "rv100-sheet.pdf#page=1" }];
      mixer.cites = ["rv100-sheet.pdf#page=1"];
    });
    expect(family(both).products[0]?.sources.at(-1)).toMatchObject({ label: "Tap Test, Data sheet, technical (PDF)", page: "PDF page 1" });
  });

  it("refuses two files of one name in other folders, advising a new file name, and counts them", () => {
    const three = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      const mixer = firstProduct(copy);
      const sheet = (mixer.documents as Loose[])[0] as Loose;
      collection.documents = [...(collection.documents as unknown[]), { ...sheet, file: "documents/old/rv100-sheet.pdf" }, { ...sheet, file: "documents/2025/rv100-sheet.pdf" }];
      mixer.cites = ["rv100-sheet.pdf#page=1"];
    });
    expect(() => family(three)).toThrow(/collected\.json: products\[0\]\.cites: three documents answer to the name rv100-sheet\.pdf: .*; rename the files so that each has a name of its own/u);
  });
});

describe("a part's own keys and its duplicates (L2, L4)", () => {
  const WALNUT = "Walnut handle: RH 10 LS";
  const site = glossed(opting(FAMILY_SIDECAR, ["separate"]), { [WALNUT]: "Λαβή από καρυδιά: RH 10 LS", "Walnut handle:  RH 10 LS": "Λαβή από καρυδιά: RH 10 LS" });

  it("stops on a key of a part that leftOut does not name, and digests once it does", () => {
    const keyed = edited(FAMILY_COLLECTED, (copy) => {
      firstProduct(copy).separate = [{ text: WALNUT, sourceUrl: PAGE, printed: { name: "Walnut handle", code: "RH 10 LS" } }];
    });
    expect(() => family(keyed, site)).toThrow(/site\.json: leftOut: collected\.json prints products\[\]\.separate\[\]\.printed, which the record does not show/u);
    const named = edited(site, (copy) => {
      (copy as Loose).leftOut = { "products[].separate[].printed": "The name and code the text joins." };
    });
    expect(family(keyed, named).products[0]?.scope?.separate.map((part) => part.en)).toEqual([WALNUT]);
  });

  it("shows once a part printed twice with other white space (P4a)", () => {
    const twice = edited(FAMILY_COLLECTED, (copy) => {
      firstProduct(copy).separate = [
        { text: WALNUT, sourceUrl: PAGE },
        { text: "Walnut handle:  RH 10 LS", sourceUrl: PAGE },
      ];
    });
    expect(family(twice, site).products[0]?.scope?.separate.map((part) => part.en)).toEqual([WALNUT]);
  });

  it("refuses a part a shown feature prints, so that neither list hides it (P4b)", () => {
    const both = edited(FAMILY_COLLECTED, (copy) => {
      const mixer = firstProduct(copy);
      mixer.features = ["Built-in part: RB 20"];
      mixer.separate = [{ text: "Built-in part: RB 20", sourceUrl: PAGE }];
    });
    const shows = glossed(opting(FAMILY_SIDECAR, ["features", "separate"]), { "Built-in part: RB 20": "Εντοιχιζόμενο τμήμα: RB 20" });
    expect(() => family(both, shows)).toThrow(/collected\.json: products\[0\]\.separate\[0\]: "Built-in part: RB 20" is printed in the shown feature "Built-in part: RB 20": show it in one list/u);
  });
});

describe("a product typed like a property every object inherits (L5)", () => {
  it("digests a product typed «constructor» (P5b)", () => {
    const odd = edited(FAMILY_COLLECTED, (copy) => {
      firstProduct(copy).type = "constructor";
    });
    expect(family(odd, glossed(FAMILY_SIDECAR, { constructor: "κατασκευαστής" })).products[0]?.type).toEqual({ el: "κατασκευαστής", en: "constructor" });
  });
});
