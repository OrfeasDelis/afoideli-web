// Words that also find an entry (wave 9; the owner's answer of 2026-11-23, «Yes: the finish names the makers print, and each
// product's category»): a product is found by the names of the finishes its record documents and by its category's label,
// as well as by its name, line and extra words. They join its extra words, which find it and are never shown. A word the
// entry already holds, as the search compares words (foldText: no accents, lower case, σ for ς), is not written again:
// a word of the query is matched only against the words of the entry, one at a time (match.ts: a query's word never holds
// white space), so the answers are those of every name written out in full, in fewer bytes for a tap whose forty finishes
// share «PVD», «Brushed» and «Matt». Pure: nothing it is given changes.
import type { SearchEntry } from "./document.ts";
import { foldText } from "./text.ts";

const WHITESPACE = /\s+/u;

const wordsOf = (text: string): readonly string[] => text.split(WHITESPACE).filter((word) => word !== "");

/** The entry with each word of `names` it does not hold yet added to its extra words, once, in their order; the entry itself when none is new. */
export function withWords<T extends Pick<SearchEntry, "name" | "meta" | "extra">>(entry: T, names: readonly string[]): T {
  const held = new Set(wordsOf(foldText(`${entry.name} ${entry.meta} ${entry.extra}`)));
  const added = wordsOf(names.join(" ")).filter((word) => {
    const folded = foldText(word);
    if (held.has(folded)) return false;
    held.add(folded);
    return true;
  });
  return added.length === 0 ? entry : { ...entry, extra: [entry.extra, ...added].filter((part) => part !== "").join(" ") };
}
