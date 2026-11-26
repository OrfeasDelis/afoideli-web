// Everyday queries a visitor types, on the site's own search document, each of which must find what it means although
// the records write it otherwise: «κουζίνα» (the records write «Κουζίνες»), «βρύσες» (they write «μπαταρία»),
// «καθρέφτης» («Καθρέπτες»), «έπιπλο μπάνιου» («Έπιπλα μπάνιου»), a code typed while the keyboard was set to Greek, and
// a name whose Greek capital the visitor types as the Latin letter it looks like. What each must find is read from the
// document and the taxonomy, so no record is named.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { siteSearchDocument } from "@/components/pages/site-search";
import { category } from "@/lib/content/taxonomy";
import type { SearchDocument, SearchEntry } from "@/lib/search/document";
import { findAll, prepareSearch } from "@/lib/search/match";
import { foldText } from "@/lib/search/text";

const hrefs = (entries: readonly SearchEntry[]): readonly string[] => entries.map((entry) => entry.href);

/** The entries whose folded line or extra words hold a folded word. */
function holding(document: SearchDocument, word: string, kind: SearchEntry["kind"]): readonly string[] {
  const folded = foldText(word);
  return hrefs(document.entries.filter((entry) => entry.kind === kind && foldText(`${entry.meta} ${entry.extra}`).includes(folded)));
}

/** A category's label in Greek, from the taxonomy. */
const label = (id: string): string => category(id, "el")?.label ?? "";

/** Latin capitals and the Greek letters the same keys type on the standard Greek layout. */
const GREEK_KEYS: Readonly<Record<string, string>> = {
  A: "Α", B: "Β", C: "Ψ", D: "Δ", E: "Ε", F: "Φ", G: "Γ", H: "Η", I: "Ι", J: "Ξ", K: "Κ", L: "Λ", M: "Μ",
  N: "Ν", O: "Ο", P: "Π", R: "Ρ", S: "Σ", T: "Τ", U: "Θ", V: "Ω", X: "Χ", Y: "Υ", Z: "Ζ",
};
/** Greek capitals that look like Latin ones, and the Latin twin a visitor types. */
const LOOK_ALIKES: Readonly<Record<string, string>> = { Α: "A", Β: "B", Ε: "E", Ζ: "Z", Η: "H", Ι: "I", Κ: "K", Μ: "M", Ν: "N", Ο: "O", Ρ: "P", Τ: "T", Υ: "Y", Χ: "X" };

describe("the review's everyday queries, on the site's own document", async () => {
  const document = await siteSearchDocument("el");
  const prepared = prepareSearch(document);
  const found = (query: string): readonly string[] => hrefs(findAll(prepared, query));

  it("finds a kitchen by «κουζίνα»: every collection filed under kitchens", () => {
    const kitchens = holding(document, label("kitchens"), "collection");
    expect(kitchens.length).toBeGreaterThan(0);
    expect(found("κουζίνα")).toEqual(expect.arrayContaining([...kitchens]));
  });

  it("finds the taps by «βρύσες», through the owner's synonyms: every product whose line says «μπαταρία»", () => {
    const taps = holding(document, "μπαταρία", "product");
    expect(taps.length).toBeGreaterThan(0);
    expect(found("βρύσες")).toEqual(expect.arrayContaining([...taps]));
  });

  it("finds the mirrors by «καθρέφτης», as the category writes «Καθρέπτες»", () => {
    const mirrors = holding(document, label("mirrors"), "collection");
    expect(mirrors.length).toBeGreaterThan(0);
    expect(found("καθρέφτης")).toEqual(expect.arrayContaining([...mirrors]));
  });

  it("finds bathroom furniture by «έπιπλο μπάνιου»: every collection filed under it", () => {
    const furniture = holding(document, label("furniture"), "collection");
    expect(furniture.length).toBeGreaterThan(0);
    expect(found("έπιπλο μπάνιου")).toEqual(expect.arrayContaining([...furniture]));
  });

  it("finds a product's code typed while the keyboard was set to Greek", () => {
    const code = document.entries.find((entry) => entry.kind === "product" && /^[A-PR-Z]+\d+$/u.test(entry.name));
    expect(code).toBeDefined();
    const typed = Array.from(code?.name ?? "", (character) => GREEK_KEYS[character] ?? character).join("");
    expect(typed).not.toBe(code?.name);
    expect(found(typed)).toContain(code?.href);
  });

  it("finds a name written with a Greek capital when the visitor types the Latin letter it looks like", () => {
    const named = document.entries.find((entry) => /\d[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]|[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]\d/u.test(entry.name));
    expect(named).toBeDefined();
    const typed = Array.from(named?.name ?? "", (character) => LOOK_ALIKES[character] ?? character).join("");
    expect(typed).not.toBe(named?.name);
    expect(found(typed)).toContain(named?.href);
  });
});

describe("the English document", async () => {
  const document = await siteSearchDocument("en");
  const prepared = prepareSearch(document);
  const found = (query: string): readonly string[] => hrefs(findAll(prepared, query));

  it("finds the mixers by «faucet» and the washbasins by «sink», through the owner's synonyms", () => {
    const mixers = holding(document, "mixer", "product");
    const basins = holding(document, "washbasin", "product");
    expect(mixers.length).toBeGreaterThan(0);
    expect(basins.length).toBeGreaterThan(0);
    expect(found("faucet")).toEqual(expect.arrayContaining([...mixers]));
    expect(found("sink")).toEqual(expect.arrayContaining([...basins]));
  });
});
