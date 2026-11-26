// The site search's document: one per language, what the header's and the menu's search fields match against and what
// the results page lists. It is no part of the pages, where it would make up most of each page's weight (measured:
// 175 KB of Contact's 232 KB): the browser loads it once, when the search is first opened, from an address that names
// its version, and may keep it for as long as that version stands. Its version is a hash of what it holds, so a new
// process with other content (a publish) gives it a new address and nothing stale is read. Pure, with no Node built-in,
// so the browser runs it too: the hash is a small FNV-1a over the JSON, enough to tell two catalogues apart (it guards
// no secret). parseSearchDocument reads the loaded JSON at the boundary: the browser trusts nothing it fetched, and an
// address that leads off the site is refused, since every result is a link.

/** The kinds of record the search finds; each is a group of the results. */
export type SearchKind = "brand" | "collection" | "product";

export const SEARCH_KINDS: readonly SearchKind[] = ["brand", "collection", "product"];

/** One result: a brand, collection or product the stage serves, in the page's language. */
export interface SearchEntry {
  readonly kind: SearchKind;
  /** The name as the maker writes it: the result's title. */
  readonly name: string;
  /** The line under the name: the brand, and a product's type. */
  readonly meta: string;
  /** The record's page on this site. */
  readonly href: string;
  /**
   * Words that find the entry without being shown: a summary, a product's collection, the places it is filed under, a
   * product's category and the names of the finishes its record documents (words.ts).
   */
  readonly extra: string;
}

/** What the search matches against in one language. */
export interface SearchDocument {
  /** A hash of the entries and the synonyms: the document's address names it. */
  readonly version: string;
  readonly entries: readonly SearchEntry[];
  /** Groups of words that find one another (content/site/synonyms.json), in this language. */
  readonly synonyms: readonly (readonly string[])[];
}

/** FNV-1a, 64 bits as two 32-bit halves, over the text's UTF-16 code units, in 16 hexadecimal digits. */
function hash(text: string): string {
  let high = 0xcbf29ce4;
  let low = 0x84222325;
  for (let i = 0; i < text.length; i += 1) {
    low = (low ^ text.charCodeAt(i)) >>> 0;
    // Multiply the 64-bit value by the FNV prime 0x100000001b3: low * 0x1b3, plus (low << 8) into the high half, plus high * 0x1b3.
    const lowProduct = low * 0x1b3;
    const carry = Math.floor(lowProduct / 0x100000000);
    high = (Math.imul(high, 0x1b3) + Math.imul(low, 0x100) + carry) >>> 0;
    low = lowProduct >>> 0;
  }
  return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
}

/** The entry with the fields the search uses, in a fixed order; anything else a caller's entry carries is left out. */
function entryOf(entry: SearchEntry): SearchEntry {
  return { kind: entry.kind, name: entry.name, meta: entry.meta, href: entry.href, extra: entry.extra };
}

/** The document of these entries and synonym groups, with its version. */
export function searchDocument(entries: readonly SearchEntry[], synonyms: readonly (readonly string[])[]): SearchDocument {
  const own = entries.map(entryOf);
  const groups = synonyms.map((group) => [...group]);
  return { version: hash(JSON.stringify([own, groups])), entries: own, synonyms: groups };
}

const isString = (value: unknown): value is string => typeof value === "string";

/** An address on this site: one leading slash, never two, so never another host. */
const isSitePath = (value: unknown): value is string => isString(value) && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\");

function isEntry(value: unknown): value is SearchEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (SEARCH_KINDS as readonly unknown[]).includes(entry.kind) && isString(entry.name) && isString(entry.meta) && isSitePath(entry.href) && isString(entry.extra);
}

const isGroup = (value: unknown): value is readonly string[] => Array.isArray(value) && value.length >= 2 && value.every(isString);

/** The document a response held, or null when it is not one. */
export function parseSearchDocument(value: unknown): SearchDocument | null {
  if (typeof value !== "object" || value === null) return null;
  const document = value as Record<string, unknown>;
  if (!isString(document.version) || !Array.isArray(document.entries) || !Array.isArray(document.synonyms)) return null;
  if (!document.entries.every(isEntry) || !document.synonyms.every(isGroup)) return null;
  return { version: document.version, entries: document.entries.map(entryOf), synonyms: document.synonyms.map((group: readonly string[]) => [...group]) };
}
