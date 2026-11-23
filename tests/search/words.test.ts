// Wave 9 (the owner's answer of 2026-11-23, «Yes: the finish names the makers print, and each product's category»): a
// product is also found by the names of the finishes its record documents and by its category's label. Those words join
// the entry's extra words (found, never shown), each word once, none the entry already holds as the search compares words,
// so that a tap whose forty finishes share «PVD», «Brushed» and «Matt» carries each of them once; and the answers are the
// same as with every name written out, since the search asks only whether a word of the query is part of a word of the entry.
import { describe, expect, it } from "vitest";
import { searchDocument, type SearchEntry } from "@/lib/search/document";
import { findAll, prepareSearch } from "@/lib/search/match";
import { withWords } from "@/lib/search/words";

const product = (name: string, meta: string, extra = ""): SearchEntry => ({ kind: "product", name, meta, href: `/products/${name.toLowerCase()}`, extra });

describe("withWords", () => {
  it("adds each word of the names the entry does not hold, once, in their order, after its own extra words", () => {
    const entry = product("ZX1", "Brand · Μπαταρία νιπτήρα", "Collection One");
    const words = ["PVD Brushed Gold", "PVD Brushed Copper", "Matt Black", "Μπαταρίες"];
    expect(withWords(entry, words).extra).toBe("Collection One PVD Brushed Gold Copper Matt Black Μπαταρίες");
  });

  it("compares words as the search does: accents, case and final sigma folded, so «ΧΡΩΜΙΟ» is not added beside «Χρώμιο»", () => {
    const entry = product("ZX2", "Brand · Ντους", "Χρώμιο");
    expect(withWords(entry, ["ΧΡΩΜΙΟ", "χρωμιο", "Ματ", "ΜΑΤ", "Λευκός", "ΛΕΥΚΟΣ"]).extra).toBe("Χρώμιο Ματ Λευκός");
  });

  it("leaves the entry as it was when nothing is new, and changes no entry it is given", () => {
    const entry = Object.freeze(product("ZX3", "Brand · Νιπτήρας", "Λευκό"));
    expect(withWords(entry, [])).toBe(entry);
    expect(withWords(entry, ["λευκό", " ", "", "ZX3 Brand"])).toBe(entry);
    const added = withWords(entry, ["Μαύρο"]);
    expect(added).not.toBe(entry);
    expect(added).toEqual({ ...entry, extra: "Λευκό Μαύρο" });
    expect(entry.extra).toBe("Λευκό");
  });

  it("starts the extra words with the names when the entry has none, at any white space", () => {
    expect(withWords(product("ZX4", "Brand · Λεκάνη"), ["Matt White", "  Gloss\twhite  "]).extra).toBe("Matt White Gloss");
  });

  it("gives the answers that every name written out in full gives, for words, parts of words, several words and codes", () => {
    const names = ["PVD Brushed Gold", "PVD Brushed Copper", "Matt Black", "Λευκό ματ", "Λευκό γυαλιστερό", "Χρώμιο", "60×120 Grey"];
    const entries = [product("ZX5", "Brand · Μπαταρία", "Collection Two"), product("ZX6", "Brand · Λεκάνη", "Λευκό"), product("ZX7", "Other · Νιπτήρας")];
    const listed = searchDocument(entries.map((entry, index) => ({ ...entry, extra: [entry.extra, ...names.slice(index)].join(" ") })), []);
    const merged = searchDocument(entries.map((entry, index) => withWords(entry, names.slice(index))), []);
    expect(JSON.stringify(merged).length).toBeLessThan(JSON.stringify(listed).length);
    const queries = ["gold", "brushed copper", "pvd", "χρωμιο", "λευκο ματ", "λευκά", "γυαλιστ", "60x120", "grey brand", "brushed λεκανη", "black νιπτηρας", "zzz"];
    for (const query of queries) {
      expect(findAll(prepareSearch(merged), query).map((entry) => entry.href), query).toEqual(findAll(prepareSearch(listed), query).map((entry) => entry.href));
    }
  });
});
