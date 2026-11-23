// Wave 9 (the owner's answer of 2026-11-23, «Yes: the finish names the makers print, and each product's category»): on the
// site's own documents, in Greek and in English, a product is found by the name of every finish its record documents and by
// its category's label, through the search's own matching, and by no other new word: every word the document adds to a
// product is a word of those names. What each must find is read from the data layer and the taxonomy, so no record is named.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { categoryIds } from "@/components/prototype/nav";
import { siteSearchDocument } from "@/components/prototype/site-search";
import { getSearchIndex, listProducts } from "@/lib/content";
import { category } from "@/lib/content/taxonomy";
import { wordStem } from "@/lib/search/forms";
import { findAll, prepareSearch } from "@/lib/search/match";
import { foldText } from "@/lib/search/text";

/** A text's words as the search compares them. */
const wordsOf = (text: string): readonly string[] => foldText(text).split(/\s+/u).filter((word) => word !== "");

/** Each Latin letter and the Greek letter the same key types on the standard Greek layout, and back (the Q key types no letter). */
const KEYS: readonly (readonly [string, string])[] = [
  ["a", "α"], ["b", "β"], ["c", "ψ"], ["d", "δ"], ["e", "ε"], ["f", "φ"], ["g", "γ"], ["h", "η"], ["i", "ι"], ["j", "ξ"], ["k", "κ"], ["l", "λ"], ["m", "μ"],
  ["n", "ν"], ["o", "ο"], ["p", "π"], ["r", "ρ"], ["s", "σ"], ["t", "τ"], ["u", "θ"], ["v", "ω"], ["x", "χ"], ["y", "υ"], ["z", "ζ"],
];
const OTHER_LAYOUT: Readonly<Record<string, string>> = Object.fromEntries([...KEYS, ...KEYS.map(([latin, greek]) => [greek, latin] as const)]);

for (const locale of ["el", "en"] as const) {
  describe(`the ${locale === "el" ? "Greek" : "English"} document`, async () => {
    const document = await siteSearchDocument(locale);
    const prepared = prepareSearch(document);
    const found = (query: string): ReadonlySet<string> => new Set(findAll(prepared, query).map((entry) => entry.href));
    const cards = (await listProducts(locale, { finishes: true })).items;
    const filed = await Promise.all(
      categoryIds().map(async (id) => ({ label: category(id, locale)?.label ?? "", hrefs: (await listProducts(locale, { category: id })).items.map((card) => card.href) })),
    );

    it("finds each product by the name of every finish its record documents", () => {
      const byName = new Map<string, readonly string[]>();
      for (const card of cards) for (const finish of card.finishes ?? []) byName.set(finish.name, [...(byName.get(finish.name) ?? []), card.href]);
      expect(byName.size).toBeGreaterThan(0);
      for (const [name, hrefs] of byName) {
        const hits = found(name);
        expect(hrefs.filter((href) => !hits.has(href)), name).toEqual([]);
      }
    });

    it("finds each product by its category's label", () => {
      expect(filed.some(({ hrefs }) => hrefs.length > 0)).toBe(true);
      for (const { label, hrefs } of filed) {
        const hits = found(label);
        expect(hrefs.filter((href) => !hits.has(href)), label).toEqual([]);
      }
    });

    it("reads those words with the search's own matching: a finish word in capitals without accents, or typed on the keyboard's other layout", () => {
      const holders = new Map<string, Set<string>>();
      for (const card of cards) {
        for (const word of (card.finishes ?? []).flatMap((finish) => finish.name.split(/\s+/u))) {
          if (/^\p{L}{4,}$/u.test(word)) holders.set(word, new Set([...(holders.get(word) ?? []), card.href]));
        }
      }
      const latin = [...holders.keys()].find((word) => /^[a-z]+$/iu.test(word));
      const greek = [...holders.keys()].find((word) => /^\p{Script=Greek}+$/u.test(word));
      for (const word of [latin, greek]) {
        if (word === undefined) continue;
        const capitals = foldText(word).toUpperCase();
        const swapped = Array.from(foldText(word), (letter) => OTHER_LAYOUT[letter] ?? letter).join("");
        for (const typed of [capitals, swapped]) {
          const hits = found(typed);
          expect([...(holders.get(word) ?? [])].filter((href) => !hits.has(href)), `${word} as ${typed}`).toEqual([]);
        }
      }
      expect(latin ?? greek).toBeDefined();
    });

    it("reads a category's label through the owner's synonyms: a product is found by each word of its label's group", () => {
      let checked = 0;
      for (const { label, hrefs } of filed) {
        const stem = wordStem(foldText(label));
        for (const group of document.synonyms.filter((words) => words.some((word) => wordStem(foldText(word)) === stem))) {
          for (const word of group) {
            const hits = found(word);
            expect(hrefs.filter((href) => !hits.has(href)), `${label} by ${word}`).toEqual([]);
            checked += hrefs.length;
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
    });

    it("adds to a product no word but those of its documented finishes' names and its category's label", async () => {
      const before = new Map((await getSearchIndex(locale)).filter((entry) => entry.kind === "product").map((entry) => [entry.href, entry] as const));
      const labels = new Map(filed.flatMap(({ label, hrefs }) => hrefs.map((href) => [href, label] as const)));
      const finishes = new Map(cards.map((card) => [card.href, (card.finishes ?? []).map((finish) => finish.name)] as const));
      let added = 0;
      for (const entry of document.entries.filter((item) => item.kind === "product")) {
        const own = before.get(entry.href);
        if (own === undefined) continue;
        const held = new Set(wordsOf(`${own.name} ${own.meta} ${own.extra}`));
        const allowed = new Set(wordsOf([labels.get(entry.href) ?? "", ...(finishes.get(entry.href) ?? [])].join(" ")));
        const fresh = wordsOf(entry.extra).filter((word) => !held.has(word));
        expect(fresh.filter((word) => !allowed.has(word)), entry.href).toEqual([]);
        expect([entry.name, entry.meta], entry.href).toEqual([own.name, own.meta]);
        added += fresh.length;
      }
      expect(added).toBeGreaterThan(0);
    });
  });
}
