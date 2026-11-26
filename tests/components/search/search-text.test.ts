// components/ui/Search/search-text.ts: how the search reads text (the original design package's Search README: "Greek
// matching ignores tonos and final sigma: «πετρα» finds «πέτρας»"; the matched part of each name is underlined).
// foldSearchText is the original's AfoiDeli.norm, checked on every string of the original's index in both languages,
// with one defect fixed: the original replaces ς before it lowers the case, so a capital Σ at the end of a word comes
// out as ς and «ΠΕΤΡΑΣ» finds nothing. matchRange gives the matched part in the name's own characters, as the
// original's hl() does wherever folding keeps the name's length. No colour or font literal appears here: npm run
// verify scans tests too.
import { describe, expect, it } from "vitest";
import { foldSearchText, matchRange, queryTokens } from "@/components/ui/Search/search-text";
import { LANGS } from "../../parity/component-parity.ts";
import { systemNorm, systemSearchIndex } from "./system-search.ts";

/** Every string the original's search matches: the names, lines and extra words of its index, in both languages. */
const SAMPLES: readonly string[] = [
  ...new Set(LANGS.flatMap((lang) => systemSearchIndex(lang).flatMap((entry) => [entry.name, entry.meta, entry.extra]))),
].filter((sample) => sample !== "");

/** The names of the original's index, which the results show. */
const NAMES: readonly string[] = [...new Set(LANGS.flatMap((lang) => systemSearchIndex(lang).map((entry) => entry.name)))];

/** The original's hl(): the match of the token in the folded name, read back at the same positions of the name. */
function systemRange(name: string, token: string): readonly [number, number] | null {
  const start = systemNorm(name).indexOf(token);
  return start < 0 ? null : [start, start + token.length];
}

describe("foldSearchText", () => {
  it("folds every string of the original design package's index as AfoiDeli.norm does", () => {
    expect(SAMPLES.length).toBeGreaterThan(50);
    for (const sample of SAMPLES) expect(foldSearchText(sample)).toBe(systemNorm(sample));
  });

  it("ignores tonos, dialytika and case", () => {
    expect(foldSearchText("Πέτρα")).toBe("πετρα");
    expect(foldSearchText("ΠΈΤΡΑ")).toBe("πετρα");
    expect(foldSearchText("Ευφυΐα")).toBe("ευφυια");
    expect(foldSearchText("Νιπτήρες")).toBe(foldSearchText("νιπτηρεσ"));
  });

  it("reads final sigma as sigma, also a capital Σ at the end of a word, which AfoiDeli.norm leaves as ς", () => {
    expect(foldSearchText("πέτρας")).toBe("πετρασ");
    expect(foldSearchText("ΠΕΤΡΑΣ")).toBe("πετρασ");
    expect(systemNorm("ΠΕΤΡΑΣ")).toBe("πετρας");
    expect(foldSearchText("ΟΨΗ ΠΕΤΡΑΣ ΚΑΙ ΞΥΛΟΥ")).toBe("οψη πετρασ και ξυλου");
  });

  it("is AfoiDeli.norm of the lower-case text, so capitals fold like the rest", () => {
    for (const sample of SAMPLES) {
      const capitals = sample.toUpperCase();
      expect(foldSearchText(capitals)).toBe(systemNorm(capitals.toLowerCase()));
    }
  });

  it("folds folded text to itself, so the index's pre-folded extra words match as the original design package's do", () => {
    for (const sample of SAMPLES) expect(foldSearchText(foldSearchText(sample))).toBe(foldSearchText(sample));
  });
});

describe("queryTokens", () => {
  it("splits the trimmed, folded query at whitespace, as bindSearch does", () => {
    expect(queryTokens("  Pierre   Βίβ ")).toEqual(["pierre", "βιβ"]);
    expect(queryTokens("ΠΈΤΡΑΣ\tνιπτήρας")).toEqual(["πετρασ", "νιπτηρασ"]);
  });

  it("has no token for an empty or blank query", () => {
    expect(queryTokens("")).toEqual([]);
    expect(queryTokens(" \t\n ")).toEqual([]);
  });
});

describe("matchRange", () => {
  it("finds the token in the name and gives the range in the name's own characters", () => {
    expect(matchRange("Όψη πέτρας", "πετρα")).toEqual([4, 9]);
    expect(matchRange("Pierre Vive", "vive")).toEqual([7, 11]);
  });

  it("gives the original design package's range for every word of every name in its index", () => {
    const cases = NAMES.flatMap((name) => systemNorm(name).split(/\s+/).filter(Boolean).map((token) => ({ name, token })));
    expect(cases.length).toBeGreaterThan(40);
    for (const { name, token } of cases) {
      expect(systemNorm(name)).toHaveLength(name.length);
      expect(matchRange(name, token)).toEqual(systemRange(name, token));
    }
  });

  it("keeps to the name's characters where folding changes the name's length", () => {
    // «Pétra» with its accent written as a combining mark: six characters that fold to five.
    const decomposed = "Pétra";
    expect(matchRange(decomposed, "tra")).toEqual([3, 6]);
    expect(matchRange(decomposed, "pe")).toEqual([0, 3]);
    expect(matchRange("ΠΕΤΡΑΣ", "πετρασ")).toEqual([0, 6]);
  });

  it("finds nothing for a token the name lacks, or for an empty token", () => {
    expect(matchRange("Kore", "kronos")).toBeNull();
    expect(matchRange("Kore", "")).toBeNull();
  });
});
