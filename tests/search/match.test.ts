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

// BR-03 (wave 8; the owner's answer): everyday Greek. Word forms, look-alike letters, the wrong keyboard and the owner's
// short list of synonyms, on a document of made-up entries written as the records write theirs.
describe("everyday Greek", () => {
  const document = searchDocument(
    [
      entry("collection", "Cucina Uno", "Brand A", "Κουζίνες"),
      entry("product", "SMILE 100Ε", "Brand B · Έπιπλα μπάνιου"),
      entry("product", "ZOX5515", "Brand C · Μπαταρία νιπτήρα μίας οπής"),
      entry("product", "R97778", "Brand C · Αξεσουάρ"),
      entry("product", "ALFA 60×120", "Brand D · Πλακάκι"),
      entry("collection", "Specchio", "Brand E", "Καθρέπτες"),
      entry("product", "Lavabo", "Brand F · Washbasin"),
      entry("collection", "Colori", "Brand G", "Σε δέκα χρώματα"),
    ],
    [
      ["μπαταρία", "βρύση"],
      ["καθρέπτης", "καθρέφτης"],
    ],
  );
  const prepared = prepareSearch(document);
  const names = (query: string): readonly string[] => findAll(prepared, query).map((item) => item.name);

  it("finds a word in another of its forms: singular and plural, nominative and genitive", () => {
    expect(names("κουζίνα")).toEqual(["Cucina Uno"]);
    expect(names("έπιπλο μπάνιου")).toEqual(["SMILE 100Ε"]);
    expect(names("μπαταρίες")).toEqual(["ZOX5515"]);
    expect(names("πλακάκια")).toEqual(["ALFA 60×120"]);
  });

  it("finds a code whose Greek capital looks like the Latin one typed, and a size typed with x for ×", () => {
    expect(names("Smile 100E")).toEqual(["SMILE 100Ε"]);
    expect(names("100Ε")).toEqual(["SMILE 100Ε"]);
    expect(names("60x120")).toEqual(["ALFA 60×120"]);
  });

  it("finds a code typed while the keyboard was set to Greek, and a Greek word typed while it was set to Latin", () => {
    expect(names("ΖΟΧ5515")).toEqual(["ZOX5515"]);
    expect(names("ζοχ5515")).toEqual(["ZOX5515"]);
    expect(names("Ρ97778")).toEqual(["R97778"]);
    expect(names("koyzina")).toEqual(["Cucina Uno"]);
  });

  it("finds a word through the owner's synonyms, in any of its forms, and through their spellings", () => {
    expect(names("βρύσες")).toEqual(["ZOX5515"]);
    expect(names("βρύση")).toEqual(["ZOX5515"]);
    expect(names("καθρέφτης")).toEqual(["Specchio"]);
    expect(names("καθρέφτες")).toEqual(["Specchio"]);
  });

  it("finds nothing where nothing is held, and nothing through a word that is no synonym", () => {
    expect(names("χρώμα")).toEqual(["Colori"]);
    expect(names("χρώμιο")).toEqual([]);
    expect(names("νεροχύτης")).toEqual([]);
    expect(names("sink")).toEqual([]);
    expect(names("zzzz")).toEqual([]);
  });

  it("reads a word typed on the other layout only when it finds nothing as typed", () => {
    // «αλφα» is ALFA typed while the keyboard was set to Greek: as typed it finds nothing, read on the other layout it does.
    expect(names("αλφα")).toEqual(["ALFA 60×120"]);
    // "lavabo" is found as typed; its Greek reading is never tried.
    expect(names("lavabo")).toEqual(["Lavabo"]);
  });
});
