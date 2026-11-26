// The search document in the browser (RD-02, CD-02, BR-09; wave 8): no page carries it; the header's and the menu's search
// fields load it from the address the frame names, the first time a field is used, and share it for the rest of the visit
// (client-side navigation keeps it, and the browser's own cache keeps the address's answer across visits, lib/search/
// response.ts). One request per address, however many fields ask; a failed load is forgotten, so the next use asks again.
// What comes back is read as untrusted input (parseSearchDocument).
import { parseSearchDocument, type SearchDocument } from "@/lib/search/document";

const loading = new Map<string, Promise<SearchDocument>>();
const loaded = new Map<string, SearchDocument>();

/** The document at `href`, already loaded in this visit, or null. */
export function loadedSearchDocument(href: string): SearchDocument | null {
  return loaded.get(href) ?? null;
}

/** The document at `href`: asked for once, then the same promise for every caller. */
export function loadSearchDocument(href: string): Promise<SearchDocument> {
  const known = loading.get(href);
  if (known !== undefined) return known;
  const load = fetch(href, { credentials: "same-origin", headers: { Accept: "application/json" } }).then(async (response) => {
    if (!response.ok) throw new Error(`the search document answered ${response.status}`);
    const document = parseSearchDocument(await response.json());
    if (document === null) throw new Error("the search document is not one");
    loaded.set(href, document);
    return document;
  });
  loading.set(href, load);
  load.catch(() => loading.delete(href));
  return load;
}
