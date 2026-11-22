// What a query finds in the search document (BR-02; wave 8): every entry whose folded name, line and extra words hold every
// word of the query, in the document's order (brands, then collections, then products, each in the catalogue's order). The
// header's and the menu's fields show the first few with the true count; the results page lists them all. The same function
// runs in the browser, over the loaded document, and on the server for the results page, so both always agree. Pure.
//
// BR-03 (wave 8; the owner's answer): everyday Greek. Each word of the query is read in one of two ways:
// - an ordinary word by its stem (forms.ts: «κουζίνα» finds «Κουζίνες», «έπιπλο μπάνιου» finds «Έπιπλα μπάνιου») and by
//   the stems of the words the owner lists as its synonyms (content/site/synonyms.json: «βρύσες» finds «μπαταρία»). A word
//   belongs to a group when its stem is a group word's stem, or, from three letters on, begins one (the visitor is still
//   typing it);
// - a code (a word with figures, or of Greek and Latin letters at once) by its skeleton against the entries' skeletons
//   (letters.ts: «100E» finds «100Ε», «60x120» finds «60×120»).
// A word that finds nothing at all is read again as typed on the keyboard's other layout (letters.ts: «ΖΟΧ5515» finds
// ZOX5515, «koyzina» finds «Κουζίνες»), and that reading is kept only if it finds something.
import type { SearchDocument, SearchEntry } from "./document.ts";
import { wordStem } from "./forms.ts";
import { isCodeLike, otherLayout, skeleton } from "./letters.ts";
import { foldText, typedWords } from "./text.ts";

/** The document with each entry's text folded once, as every query is matched against it, and the synonyms as stems. */
export interface PreparedSearch {
  readonly entries: readonly SearchEntry[];
  /** Each entry's name, line and extra words, folded. */
  readonly haystacks: readonly string[];
  /** The same, each look-alike Greek letter read as its Latin twin, for codes. */
  readonly skeletons: readonly string[];
  /** The owner's synonym groups of the document's language, each word as its stem. */
  readonly groups: readonly (readonly string[])[];
}

/** A query's matches: the first ones, up to a limit, and how many there are in all. */
export interface SearchAnswer {
  readonly total: number;
  readonly entries: readonly SearchEntry[];
}

/** How one word of the query is looked for: any of `words` in an entry's text, or any of `codes` in its skeleton. */
interface Reading {
  readonly words: readonly string[];
  readonly codes: readonly string[];
}

/** The shortest stem that belongs to a group by beginning a group word's stem. */
const MIN_RELATED = 3;

const unique = (values: readonly string[]): readonly string[] => [...new Set(values)];

/** The document, prepared for matching. */
export function prepareSearch(document: SearchDocument): PreparedSearch {
  const haystacks = document.entries.map((entry) => foldText(`${entry.name} ${entry.meta} ${entry.extra}`));
  return {
    entries: document.entries,
    haystacks,
    skeletons: haystacks.map(skeleton),
    groups: document.synonyms.map((group) => unique(group.map((word) => wordStem(foldText(word))))),
  };
}

/** Whether a stem belongs with a group word's stem: the same, or, from three letters on, its beginning. */
function related(stem: string, other: string): boolean {
  return stem === other || (stem.length >= MIN_RELATED && other.startsWith(stem));
}

/** How a folded word is looked for: a code by its skeleton, an ordinary word by its stem and its synonyms' stems. */
function readingOf(prepared: PreparedSearch, word: string): Reading {
  if (isCodeLike(word)) return { words: [], codes: [skeleton(word)] };
  const stem = wordStem(word);
  const synonyms = prepared.groups.filter((group) => group.some((other) => related(stem, other))).flat();
  return { words: unique([stem, ...synonyms]), codes: [] };
}

function holds(prepared: PreparedSearch, index: number, reading: Reading): boolean {
  const text = prepared.haystacks[index] ?? "";
  const bones = prepared.skeletons[index] ?? "";
  return reading.words.some((word) => text.includes(word)) || reading.codes.some((code) => bones.includes(code));
}

const findsAny = (prepared: PreparedSearch, reading: Reading): boolean => prepared.entries.some((_, index) => holds(prepared, index, reading));

/** A typed word's reading: as typed, else, when that finds nothing and the other layout finds something, as on the other layout. */
function readingFor(prepared: PreparedSearch, typed: string): Reading {
  const word = foldText(typed);
  const own = readingOf(prepared, word);
  if (findsAny(prepared, own)) return own;
  const swapped = foldText(otherLayout(typed));
  if (swapped === word) return own;
  const other = readingOf(prepared, swapped);
  return findsAny(prepared, other) ? other : own;
}

/** Every entry that holds every word of the query, in the document's order; none for a blank query. */
export function findAll(prepared: PreparedSearch, query: string): readonly SearchEntry[] {
  const words = typedWords(query);
  if (words.length === 0) return [];
  const readings = words.map((typed) => readingFor(prepared, typed));
  return prepared.entries.filter((_, index) => readings.every((reading) => holds(prepared, index, reading)));
}

/** The first `limit` matches of the query and the count of all of them. */
export function searchAnswer(prepared: PreparedSearch, query: string, limit: number): SearchAnswer {
  const found = findAll(prepared, query);
  return { total: found.length, entries: found.slice(0, limit) };
}
