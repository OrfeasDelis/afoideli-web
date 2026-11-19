// The header's search index (round 18): the demo dataset's entries that have a page in the prototype, and every record
// the content layer serves, so that a product, collection or brand an importer or the agent API writes can be found
// with no code. Before, the index was the demo dataset's alone. A placeholder record is no search result, and a
// placeholder sentence is not matched; where a record and a demo entry name the same thing, the record's page stands.
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import type { SearchEntry, SearchKind } from "@/components/ds/Search/search-index";
import { getSearchIndex } from "@/lib/content";
import { searchHref } from "./nav";

/** The marker every placeholder string begins with (CLAUDE.md 4). */
const PLACEHOLDER = "[PLACEHOLDER]";
/** The order of the result groups: the demo index's own. */
const KINDS: readonly SearchKind[] = ["collection", "product", "brand"];

const sameThing = (a: SearchEntry, b: SearchEntry): boolean => a.kind === b.kind && a.name === b.name;

/** A record's entry without any placeholder sentence in the words it is matched on. */
function withoutPlaceholderWords(entry: SearchEntry): SearchEntry {
  const at = entry.extra.indexOf(PLACEHOLDER);
  return at === -1 ? entry : { ...entry, extra: entry.extra.slice(0, at).trim() };
}

/** The demo's entries and the records' as one index: by kind, the demo's first in each, each address once. */
export function mergeSearchIndex(demo: readonly SearchEntry[], records: readonly SearchEntry[]): readonly SearchEntry[] {
  const served = records.filter((entry) => !entry.name.startsWith(PLACEHOLDER)).map(withoutPlaceholderWords);
  const kept = demo.filter((entry) => !served.some((record) => sameThing(record, entry)));
  const seen = new Set<string>();
  return KINDS.flatMap((kind) =>
    [...kept, ...served].filter((entry) => {
      if (entry.kind !== kind || seen.has(entry.href)) return false;
      seen.add(entry.href);
      return true;
    }),
  );
}

/** The index the header and the menu search, in Greek: the prototype is Greek only. */
export async function siteSearchIndex(): Promise<readonly SearchEntry[]> {
  // A demo result whose page the prototype has not built is left out: none leads to the shared page.
  const demo = demoSearchIndex("el").flatMap((entry) => {
    const href = searchHref(entry.name);
    return href === undefined ? [] : [{ ...entry, href }];
  });
  return mergeSearchIndex(demo, await getSearchIndex("el"));
}
