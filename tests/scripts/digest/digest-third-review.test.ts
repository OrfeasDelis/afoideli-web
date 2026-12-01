// What the third code review of the Fima import found: the withheld-words check matched letters across word
// boundaries (withholding «60 mm» refused «Spout 160 mm») and missed the words split by punctuation, by a key fact's
// colon or by invisible characters, and read neither the name nor the alt texts; a part beside a feature that only
// mentions it was refused; two hand-supplied documents alike but for the order of their fields were taken for two.
// The check now compares runs of letters and of digits (product-extras.ts). Every value here is invented.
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

const NOTE = "The sources print it two ways.";
const withholding = (feature: string, item: Loose = {}) =>
  edited(FAMILY_SIDECAR, (copy) => {
    productsOf(copy).features = true;
    productsOf(copy).items = { "RV 100": { withheldFeatures: [{ feature, note: NOTE }], ...item } };
  });
const featuring = (features: readonly string[], mutate: (mixer: Loose) => void = () => undefined) =>
  edited(FAMILY_COLLECTED, (copy) => {
    firstProduct(copy).features = features;
    mutate(firstProduct(copy));
  });
const REFUSED = /withheldFeatures\[0\]\.feature: ".*" is withheld, but the product still shows its words in /u;

describe("the withheld-words check compares runs of letters and of digits (N1)", () => {
  it.each([
    ["60 mm", "Spout 160 mm"],
    ["722 mm", "Height 1722 mm"],
    ["Eco", "Economy flow"],
    ["Cold start", "Cold starter kit"],
    ["art", "Smart tap"],
  ])("digests «%s» withheld beside a shown «%s» (FR)", (withheld, shown) => {
    const mixer = family(featuring([withheld, shown]), glossed(withholding(withheld), { [shown]: `Ελληνικά ${shown}` })).products[0];
    expect(mixer?.features?.map((feature) => feature.en)).toEqual([shown.replace(/ (?=mm)/u, "\u00A0")]);
  });

  it.each(["Spout: 160 mm", "Spout (160 mm)", "Spout - 160 mm", "Spout, 160 mm", "SPOUT 160 MM"])("refuses «spout 160 mm» withheld beside a shown «%s» (M2b)", (shown) => {
    expect(() => family(featuring(["spout 160 mm", shown]), glossed(withholding("spout 160 mm"), { [shown]: "Στόμιο" }))).toThrow(REFUSED);
  });

  it.each(["Spout 160​mm", "Spout 16­0 mm", "Spout⁠160 mm", "Spout １６０ mm"])("refuses the words with an invisible or a compatibility character, %j (M2e)", (shown) => {
    expect(() => family(featuring(["spout 160 mm", shown]), glossed(withholding("spout 160 mm"), { [shown]: "Στόμιο" }))).toThrow(REFUSED);
  });

  it("refuses a key fact split at its colon, label «Spout» and value «160 mm» (M2a)", () => {
    const collected = featuring(["spout 160 mm"], (mixer) => {
      mixer.specs = [{ label: "Spout", value: "160 mm" }];
    });
    const site = edited(withholding("spout 160 mm"), (copy) => {
      productsOf(copy).specs = { Spout: { key: "flowRate", label: { el: "Στόμιο", en: "Spout" } } };
    });
    expect(() => family(collected, site)).toThrow(/still shows its words in its fact "Spout"/u);
  });

  it("refuses the product's name printing them (M2g)", () => {
    const collected = featuring(["spout 160 mm"], (mixer) => {
      mixer.name = "Rivo mixer, spout 160 mm";
    });
    expect(() => family(collected, withholding("spout 160 mm"))).toThrow(/still shows its words in its name/u);
  });

  it("refuses an alt text printing them (M2f)", () => {
    const site = withholding("spout 160 mm", { alts: { "images/rv100.jpg": { el: "Μπαταρία με στόμιο 160 mm", en: "Mixer with its spout 160 mm" } } });
    expect(() => family(featuring(["spout 160 mm"]), site)).toThrow(/still shows its words in the alt text of images\/rv100\.jpg/u);
  });

  it("does not catch the words in another order («160 mm spout»): the README says so", () => {
    const mixer = family(featuring(["spout 160 mm", "160 mm spout"]), glossed(withholding("spout 160 mm"), { "160 mm spout": "στόμιο 160 mm" })).products[0];
    expect(mixer?.features).toHaveLength(1);
  });
});

describe("a part beside a feature (L-b)", () => {
  it("digests a code-alone part «RB 20» beside a feature that mentions it (L4c)", () => {
    const collected = featuring(["Supplied without RB 20"], (mixer) => {
      mixer.separate = [{ text: "RB 20", sourceUrl: "https://www.example.org/rivo/rv100" }];
    });
    const site = glossed(
      edited(FAMILY_SIDECAR, (copy) => {
        productsOf(copy).features = true;
        productsOf(copy).separate = true;
      }),
      { "Supplied without RB 20": "Παραδίδεται χωρίς RB 20", "RB 20": "RB 20" },
    );
    const mixer = family(collected, site).products[0];
    expect([mixer?.features?.map((line) => line.en), mixer?.scope?.separate.map((line) => line.en)]).toEqual([["Supplied without RB 20"], ["RB 20"]]);
  });
});

describe("documents of one name (L-e)", () => {
  const LIST = { file: null, url: null, title: "LISTINO 2026.pdf", kind: "price list", pages: 40, textFile: null, retrieved: "2026-12-01" };

  it("takes a hand-supplied list entered twice, its fields in another order, for one document (M3b)", () => {
    const reordered = { retrieved: "2026-12-01", textFile: null, pages: 40, kind: "price list", title: "LISTINO 2026.pdf", url: null, file: null };
    const twice = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      collection.documents = [...(collection.documents as unknown[]), LIST, reordered];
      collection.cites = ["LISTINO 2026.pdf#page=9"];
    });
    expect(family(twice).collection.sources.filter((source) => source.page === "PDF page 9")).toHaveLength(2);
  });

  it("advises, for a file and a hand-supplied list of one name, to rename the file or retitle the list", () => {
    const mixed = edited(FAMILY_COLLECTED, (copy) => {
      const collection = collectionOf(copy);
      collection.documents = [...(collection.documents as unknown[]), { ...LIST, title: "rv100-sheet.pdf" }];
      firstProduct(copy).cites = ["rv100-sheet.pdf#page=1"];
    });
    expect(() => family(mixed)).toThrow(/two documents answer to the name rv100-sheet\.pdf: .*; rename the file, or give the document supplied by hand another title/u);
  });
});
