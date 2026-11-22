// Round 17, wave 6 (the owner's answer of 22 November on Zebis Smile: «Set them in sentence case with accents; codes and model
// names stay as printed»). A maker that prints its descriptions and its type line in capitals gets them shown in sentence
// case: the sidecar holds the transcription, so that a redigest keeps it, and collected.json keeps the printed capitals. A
// transcription has the printed letters and digits in their order (case, accents and the Latin capitals typed inside Greek
// words aside), keeps every printed code whole, and the record says in `unknown` that it is a transcription and which Latin
// capitals it wrote as Greek letters. Every value here is invented; none is a supplier's.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { lookAlikesRead, sentenceCaseProblem } from "../../../scripts/lib/digest/sentence-case.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";

// «ME» and the «O» of «ΑΠO» are Latin capitals, as a maker may type them; «Μ3800» starts with a Greek capital Mu.
const PRINTED_EL = "ΒΑΣΗ ME ΣΥΡΤΑΡΙ ΑΠO MDF ΣΕ ΧΡΩΜΑ ΜΕΛΑΜΙΝΗΣ Μ3800-ΝΙΠΤΗΡΑΣ ΠΟΡΣΕΛΑΝΗΣ TOP 046 ΚΑΙ ΠΛΑΙΝΗ ΠΟΡΤΑ 12mm .";
const PRINTED_EN = ["MELAMINE BASE WITH DRAWER IN MDF COLOR M3800 AND SIDE DOOR 12mm", "TOP 046 PORCELAIN WASHBASIN"];
const CASED = {
  el: "Βάση με συρτάρι από MDF σε χρώμα μελαμίνης Μ3800 · Νιπτήρας πορσελάνης TOP 046 και πλαϊνή πόρτα 12mm",
  en: "Melamine base with drawer in MDF color M3800 and side door 12mm · TOP 046 porcelain washbasin",
};

describe("sentenceCaseProblem", () => {
  it("accepts the printed words in sentence case, accents and diaeresis restored, punctuation between the parts set anew", () => {
    expect(sentenceCaseProblem(PRINTED_EL, CASED.el)).toBeNull();
    expect(sentenceCaseProblem(PRINTED_EN.join(" · "), CASED.en)).toBeNull();
  });

  it("reads a Latin capital typed inside a Greek word as the Greek letter it looks like", () => {
    expect(sentenceCaseProblem("ΒΑΣΗ ME ΣΥΡΤΑΡΙ ΑΠO MDF", "Βάση με συρτάρι από MDF")).toBeNull();
  });

  it.each([
    ["a word added", "Βάση με ένα συρτάρι από MDF", /letters and digits are not the printed ones/u],
    ["a word left out", "Βάση με από MDF", /letters and digits are not the printed ones/u],
    ["a letter changed", "Βάση με συρτάρια από MDF", /letters and digits are not the printed ones/u],
  ])("refuses %s", (_, cased, message) => {
    expect(sentenceCaseProblem("ΒΑΣΗ ME ΣΥΡΤΑΡΙ ΑΠO MDF", cased)).toMatch(message);
  });

  it.each([
    ["a code's Greek capital written as a Latin one", "Χρώμα M3800", "«Μ3800»"],
    ["a code split by a space", "Επιφάνεια 12 mm", "«12mm»"],
    ["a code in lower case", "Χρώμα μ3800", "«Μ3800»"],
  ])("refuses %s, naming the code", (_, cased, code) => {
    const printed = cased.startsWith("Επιφάνεια") ? "ΕΠΙΦΑΝΕΙΑ 12mm" : "ΧΡΩΜΑ Μ3800";
    expect(sentenceCaseProblem(printed, cased)).toContain(code);
  });
});

describe("lookAlikesRead", () => {
  it("names each printed word whose Latin capitals the transcription writes as Greek, once, with the word it writes", () => {
    expect(lookAlikesRead("ΒΑΣΗ ME ΣΥΡΤΑΡΙ ΑΠO MDF ΚΑΙ ΑΠO ΔΡΥ", "Βάση με συρτάρι από MDF και από δρυ")).toEqual([
      { printed: "ME", written: "με" },
      { printed: "ΑΠO", written: "από" },
    ]);
  });

  it("names none where the Latin capitals stay Latin (codes, names, MDF)", () => {
    expect(lookAlikesRead("ΧΡΩΜΑ Μ3800 TOP 046 MDF", "Χρώμα Μ3800 TOP 046 MDF")).toEqual([]);
  });
});

// ---------------------------------------------------------------- the digest

/** One product printed in Greek capitals, its English in a catalogue's lines, under a type line in capitals. */
const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.products[0]!, { type: "BATHROOM FURNITURE", description: PRINTED_EL, descriptionLang: "el", catalogueEn: { description: PRINTED_EN } });
  c.products.splice(1, 1);
});

type Item = Readonly<Record<string, unknown>>;

const sidecar = (item: Item = { sentenceCase: CASED }, typeLines: Readonly<Record<string, unknown>> = { "BATHROOM FURNITURE": { el: "Έπιπλα μπάνιου", en: "Bathroom furniture" } }) =>
  edited(FAMILY_SIDECAR, (s) =>
    Object.assign(s, {
      glossary: { ...s.glossary, "BATHROOM FURNITURE": "ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ" },
      leftOut: { "products[].descriptionLang": "x", "products[].catalogueEn": "x" },
      products: { ...s.products, englishDescription: "catalogueEn.description", typeLines, items: { "Rivo basin mixer": item } },
    }),
  );

const digest = (site: unknown, collected: unknown = COLLECTED) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

describe("a description and a type line printed in capitals, set in sentence case by the sidecar", () => {
  it("shows the transcription in both languages, and the type line in sentence case", () => {
    const [product] = digest(sidecar()).products;
    expect(product?.summary).toEqual(CASED);
    expect(product?.type).toEqual({ el: "Έπιπλα μπάνιου", en: "Bathroom furniture" });
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("says in unknown that both are transcriptions of the maker's capitals, and which Latin capitals it wrote as Greek", () => {
    const unknown = digest(sidecar()).products[0]?.unknown ?? [];
    expect(unknown).toContain(
      "Its type line and description are set in sentence case from the capitals the maker prints (data/site.json): the same letters and digits in the same order, only case, accents and punctuation differing; codes and names stay as printed, and collected.json keeps the printed capitals.",
    );
    expect(unknown).toContain("The printed text types «ME» and «ΑΠO» with Latin capitals inside Greek; this record writes them as the Greek «με» and «από».");
  });

  it("no longer says that the Greek of a description printed in Greek translates the English", () => {
    const unknown = digest(sidecar()).products[0]?.unknown ?? [];
    expect(unknown.some((line) => line.includes("type, description, labels and values translates"))).toBe(false);
    expect(unknown).toContain("The source prints this record's description in Greek; the Greek of its type, labels and values translates the printed English (data/site.json) and awaits the owner's review.");
  });

  it("names only the description when the type line is not transcribed", () => {
    const unknown = digest(sidecar({ sentenceCase: CASED }, {})).products[0]?.unknown ?? [];
    expect(unknown.some((line) => line.startsWith("Its description is set in sentence case from the capitals the maker prints"))).toBe(true);
    expect(digest(sidecar({ sentenceCase: CASED }, {})).products[0]?.type).toEqual({ el: "ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ", en: "BATHROOM FURNITURE" });
  });

  it("keeps the printed capitals where the sidecar transcribes nothing", () => {
    const [product] = digest(sidecar({}, {})).products;
    expect(product?.summary).toEqual({ el: PRINTED_EL, en: PRINTED_EN.join(" · ") });
    expect(product?.unknown?.some((line) => line.includes("sentence case"))).toBe(false);
  });

  it.each([
    ["a Greek word the description does not print", { sentenceCase: { ...CASED, el: CASED.el.replace("συρτάρι", "ένα συρτάρι") } }, /site\.json: products\.items\["Rivo basin mixer"\]\.sentenceCase\.el: its letters and digits are not the printed ones/u],
    ["an English code written otherwise", { sentenceCase: { ...CASED, en: CASED.en.replace("12mm", "12 mm") } }, /site\.json: products\.items\["Rivo basin mixer"\]\.sentenceCase\.en: the printed code «12mm» is not kept as printed/u],
    ["a transcription beside a selection of printed sentences", { sentenceCase: CASED, summary: { el: "Βάση.", en: "BASE." } }, /site\.json: products\.items\["Rivo basin mixer"\]\.sentenceCase: give the summary's selection or its sentence case, not both/u],
  ])("refuses %s", (_, item, message) => {
    expect(() => digest(sidecar(item))).toThrow(message);
  });

  it("refuses a transcription of a product that prints no description", () => {
    const none = edited(COLLECTED, (c) => Object.assign(c.products[0]!, { description: null }));
    expect(() => digest(sidecar(), none)).toThrow(/site\.json: products\.items\["Rivo basin mixer"\]\.sentenceCase: the product prints no description to set in sentence case/u);
  });

  it.each([
    ["an English type line with other words", { "BATHROOM FURNITURE": { el: "Έπιπλα μπάνιου", en: "Bathroom units" } }, /site\.json: products\.typeLines\["BATHROOM FURNITURE"\]\.en: its letters and digits are not the printed ones/u],
    ["a Greek type line that is not the glossary's", { "BATHROOM FURNITURE": { el: "Ντουλάπια μπάνιου", en: "Bathroom furniture" } }, /site\.json: products\.typeLines\["BATHROOM FURNITURE"\]\.el: its letters and digits are not the printed ones/u],
    ["a type line no product prints", { "WASHBASIN UNIT": { el: "Έπιπλο νιπτήρα", en: "Washbasin unit" } }, /site\.json: products\.typeLines\["WASHBASIN UNIT"\]: no product of collected\.json prints the type "WASHBASIN UNIT"/u],
  ])("refuses %s", (_, typeLines, message) => {
    expect(() => digest(sidecar({ sentenceCase: CASED }, typeLines))).toThrow(message);
  });
});
