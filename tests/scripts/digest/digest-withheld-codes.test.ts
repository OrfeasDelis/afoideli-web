// A code a product's description prints, withheld from its summary until a conflict between the maker's sources is settled
// (round 17, wave 8, CN-08: Zebis prints one lacquer code on its Greek page and another in its English catalogue). The
// sidecar transcribes the description in sentence case without the code and names it in withheldCodes, with the reason:
// the transcription must be the printed text less that code, letter for letter, and the reason goes to the product's
// unknown. The page then shows no code a source contradicts, in either language. Every value here is invented.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const PRINTED_EL = "ΒΑΣΗ ΑΠO MDF ΣΕ ΧΡΩΜΑ ΛΑΚΑΣ 1111-ΝΙΠΤΗΡΑΣ ΠΟΡΣΕΛΑΝΗΣ TOP 046.";
const PRINTED_EN = ["MDF BASE IN LACQUER COLOR 2222", "TOP 046 PORCELAIN WASHBASIN"];
const CASED = { el: "Βάση από MDF σε χρώμα λάκας · Νιπτήρας πορσελάνης TOP 046", en: "MDF base in lacquer color · TOP 046 porcelain washbasin" };
const WITHHELD = [
  { code: "1111", note: "The Greek page prints lacquer 1111, the English catalogue 2222: no code is shown until the maker confirms it." },
  { code: "2222", note: "The Greek page prints lacquer 1111, the English catalogue 2222: no code is shown until the maker confirms it." },
];

const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.products[0]!, { type: "BATHROOM FURNITURE", description: PRINTED_EL, descriptionLang: "el", catalogueEn: { description: PRINTED_EN } });
  c.products.splice(1, 1);
});

const sidecar = (item: Readonly<Record<string, unknown>>) =>
  edited(FAMILY_SIDECAR, (s) =>
    Object.assign(s, {
      glossary: { ...s.glossary, "BATHROOM FURNITURE": "ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ" },
      leftOut: { "products[].descriptionLang": "x", "products[].catalogueEn": "x" },
      products: { ...s.products, englishDescription: "catalogueEn.description", items: { "Rivo basin mixer": item } },
    }),
  );

const digest = (item: Readonly<Record<string, unknown>>) => digestCollection(input(COLLECTED, sidecar(item), FAMILY_BRAND_SIDECAR, FOLDER));

describe("a printed code withheld from a product's summary", () => {
  it("shows the transcription without the code in both languages, and says why in unknown, once", () => {
    const [product] = digest({ sentenceCase: CASED, withheldCodes: WITHHELD }).products;
    expect(product?.summary).toEqual(CASED);
    expect(product?.unknown?.filter((line) => line === WITHHELD[0]?.note)).toHaveLength(1);
    expect(JSON.stringify(product?.summary)).not.toMatch(/1111|2222/u);
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it.each([
    ["a code neither language prints", { sentenceCase: CASED, withheldCodes: [...WITHHELD, { code: "3333", note: "x" }] }, /withheldCodes\[2\]: «3333» is printed in neither language of the description/u],
    ["a transcription that still shows a withheld code", { sentenceCase: { ...CASED, en: "MDF base in lacquer color 2222 · TOP 046 porcelain washbasin" }, withheldCodes: WITHHELD }, /withheldCodes\[1\]: the sentence case still shows «2222»/u],
    ["a transcription that leaves out more than the code", { sentenceCase: { ...CASED, el: "Βάση από MDF σε χρώμα · Νιπτήρας πορσελάνης TOP 046" }, withheldCodes: WITHHELD }, /sentenceCase\.el: its letters and digits are not the printed ones/u],
    ["a code withheld without a sentence case", { withheldCodes: WITHHELD }, /withheldCodes: a code is withheld only from a description the sidecar sets in sentence case/u],
  ])("refuses %s", (_, item, message) => {
    expect(() => digest(item)).toThrow(message);
  });

  it("leaves a summary whose sidecar withholds nothing as it was", () => {
    const [product] = digest({ sentenceCase: { el: CASED.el.replace("λάκας", "λάκας 1111"), en: CASED.en.replace("color", "color 2222") } }).products;
    expect(product?.summary).toEqual({ el: "Βάση από MDF σε χρώμα λάκας 1111 · Νιπτήρας πορσελάνης TOP 046", en: "MDF base in lacquer color 2222 · TOP 046 porcelain washbasin" });
  });
});
