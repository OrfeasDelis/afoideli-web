// BR-02 (wave 8): the search finds every match, not the first twelve: the picks under the field show the first eight and
// the true count, and the results page lists every one. Matching is the site's (Greek accents and final sigma folded, every
// word of the query held by the name, the line or the extra words), in the document's order: brands, then collections, then
// products, each in the catalogue's order.
import { describe, expect, it } from "vitest";
import { searchDocument, type SearchEntry } from "@/lib/search/document";
import { findAll, prepareSearch, searchAnswer } from "@/lib/search/match";
import { foldText, queryTokens } from "@/lib/search/text";

const entry = (kind: SearchEntry["kind"], name: string, meta = "", extra = ""): SearchEntry => ({ kind, name, meta, href: `/${kind}s/${name.toLowerCase().replace(/[^a-z0-9]+/gu, "-")}`, extra });

describe("folding", () => {
  it("drops accents and diaeresis, lowers the case and reads final sigma as sigma, also at the end of a capital word", () => {
    expect(foldText("ΠΈΤΡΑΣ Πέτρας ΰ ΐ ϊ")).toBe("πετρασ πετρασ υ ι ι");
    expect(foldText(foldText("Νιπτήρας"))).toBe(foldText("Νιπτήρας"));
  });

  it("splits the query at white space, with nothing for a blank query", () => {
    expect(queryTokens("  Λευκό   ΜΑΤ ")).toEqual(["λευκο", "ματ"]);
    expect(queryTokens("   ")).toEqual([]);
  });
});

describe("finding", () => {
  const many = Array.from({ length: 30 }, (_, index) => entry("product", `P-${index}`, "Brand · Νιπτήρας"));
  const document = searchDocument([entry("brand", "Brand A"), entry("collection", "Stone", "Brand A", "πέτρα"), ...many, entry("product", "Other", "Brand · Λεκάνη")], []);
  const prepared = prepareSearch(document);

  it("finds every entry that holds every word, in the document's order", () => {
    const found = findAll(prepared, "νιπτηρας");
    expect(found).toHaveLength(30);
    expect(found.map((item) => item.name)).toEqual(many.map((item) => item.name));
    expect(findAll(prepared, "ΠΕΤΡΑ").map((item) => item.name)).toEqual(["Stone"]);
    expect(findAll(prepared, "brand λεκανη").map((item) => item.name)).toEqual(["Other"]);
    expect(findAll(prepared, "")).toEqual([]);
  });

  it("answers the first matches up to a limit with the true count of all of them", () => {
    const answer = searchAnswer(prepared, "Νιπτήρας", 8);
    expect(answer.total).toBe(30);
    expect(answer.entries).toHaveLength(8);
    expect(answer.entries.map((item) => item.name)).toEqual(many.slice(0, 8).map((item) => item.name));
    expect(searchAnswer(prepared, "zzzz", 8)).toEqual({ total: 0, entries: [] });
  });
});
