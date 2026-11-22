// Round 17, wave 6 (the owner's answer of 22 November): English words a maker prints inside its sizes («width 190 mm. –
// length 1.900 mm**», Original Parquet) read in Greek on Greek pages, the words only («πλάτος», «μήκος»); the figures,
// units, punctuation, marks and a format's name stay as printed, and the English page keeps the printed text. Opt-in by
// the sidecar's sizeWords: a record without it keeps every size as one printed string. Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, MINIMAL_COLLECTED, MINIMAL_SIDECAR, NBSP, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const ROW = { realSize: null, surfaces: [], colours: [], codes: {}, sourceUrl: "Journal.pdf#page=4" };
const WORDED = edited(MINIMAL_COLLECTED, (c) => {
  c.collection.sizes.push(
    { ...ROW, name: "LISTELLO 90", size: "width 90 mm.* – length 1.900 mm**", thickness: "mm. 15 (nobile 4 mm.)*" } as never,
    { ...ROW, size: "width 190 mm. – length 380 mm", thickness: "15 mm" } as never,
  );
});
const WORDS = { width: "πλάτος", length: "μήκος" };
const opted = (words: Readonly<Record<string, string>> = WORDS) => edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { sizeWords: words }));
const rowsOf = (collection: ReturnType<typeof digestCollection>["collection"]) => Object.values(collection.formats).flat();

describe("a size's printed English words, in Greek on Greek pages (sizeWords)", () => {
  it("keeps every size one printed string where the sidecar does not opt in", () => {
    const { collection } = digestCollection(input(WORDED, MINIMAL_SIDECAR));
    expect(rowsOf(collection).map((row) => row.format)).toEqual(["LISTELLO 90: width 90 mm.* – length 1.900 mm**", "width 190 mm. – length 380 mm"]);
    expect(collection.keyFacts[0]?.value).toBe(`width 90${NBSP}mm.* – length 1.900${NBSP}mm** · width 190${NBSP}mm. – length 380${NBSP}mm`);
    expect(collection.unknown ?? []).not.toEqual(expect.arrayContaining([expect.stringMatching(/«width» reads/)]));
  });

  it("gives each row's Greek its words in Greek, and its English as printed; figures, units, marks and the name unchanged", () => {
    const { collection } = digestCollection(input(WORDED, opted()));
    expect(rowsOf(collection).map((row) => row.format)).toEqual([
      { el: "LISTELLO 90: πλάτος 90 mm.* – μήκος 1.900 mm**", en: "LISTELLO 90: width 90 mm.* – length 1.900 mm**" },
      { el: "πλάτος 190 mm. – μήκος 380 mm", en: "width 190 mm. – length 380 mm" },
    ]);
    expect(rowsOf(collection).map((row) => row.thickness)).toEqual(["mm. 15 (nobile 4 mm.)*", 15]);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it("changes nothing in a Greek size but the listed words", () => {
    const { collection } = digestCollection(input(WORDED, opted()));
    for (const row of rowsOf(collection)) {
      const { el, en } = row.format as { readonly el: string; readonly en: string };
      expect(el.replace(/πλάτος/g, "width").replace(/μήκος/g, "length")).toBe(en);
    }
  });

  it("states the sizes key fact in both languages the same way", () => {
    const { collection } = digestCollection(input(WORDED, opted()));
    expect(collection.keyFacts[0]).toEqual({
      label: { el: "Μεγέθη", en: "Sizes" },
      value: {
        el: `πλάτος 90${NBSP}mm.* – μήκος 1.900${NBSP}mm** · πλάτος 190${NBSP}mm. – μήκος 380${NBSP}mm`,
        en: `width 90${NBSP}mm.* – length 1.900${NBSP}mm** · width 190${NBSP}mm. – length 380${NBSP}mm`,
      },
    });
  });

  it("says in unknown which printed words the Greek page translates, and that the rest stays as printed", () => {
    const { collection } = digestCollection(input(WORDED, opted()));
    expect(collection.unknown).toContain(
      "The source prints its sizes with English words: on the Greek page «width» reads «πλάτος» and «length» reads «μήκος»; the figures, units, punctuation, marks and the formats' names stay as printed, and collected.json keeps the printed text.",
    );
  });

  it("matches a word whole and as printed: neither inside a longer word nor in another case", () => {
    const collected = edited(WORDED, (c) => Object.assign(c.collection.sizes[1]!, { size: "width 190 mm. – Width 2 mm – widths 380 mm" }));
    const { collection } = digestCollection(input(collected, opted({ width: "πλάτος", length: "μήκος", Width: "Πλάτος", widths: "πλάτη" })));
    expect(rowsOf(collection)[1]?.format).toEqual({ el: "πλάτος 190 mm. – Πλάτος 2 mm – πλάτη 380 mm", en: "width 190 mm. – Width 2 mm – widths 380 mm" });
  });

  it("leaves a size that prints none of the words one printed string", () => {
    const collected = edited(WORDED, (c) => Object.assign(c.collection.sizes[1]!, { size: "90x620 mm" }));
    const { collection } = digestCollection(input(collected, opted()));
    expect(rowsOf(collection)[1]?.format).toBe("90x620 mm");
  });

  it("keeps a record's sizes as printed when it has codes and surfaces and does not opt in (the tile fixture)", () => {
    const { collection } = digestCollection(input(TILE_COLLECTED, TILE_SIDECAR));
    expect(rowsOf(collection).every((row) => typeof row.format === "string")).toBe(true);
  });

  it.each([
    ["a word no size prints", { width: "πλάτος", length: "μήκος", height: "ύψος" }, /site\.json: sizeWords\["height"\]: no size row of collected\.json prints it/],
    ["a word a size still holds in English", { width: "πλάτος" }, /site\.json: sizeWords: «length» in collection\.sizes\[0\]\.size has no Greek; give it in sizeWords/],
  ])("refuses %s", (_, words, message) => {
    expect(() => digestCollection(input(WORDED, opted(words)))).toThrow(message);
  });
});
