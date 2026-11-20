// The site's redirects (content/site/redirects.json; round 17, R-31): an address of the current site that the new one does
// not serve, and the page it now stands at. proxy.ts reads the list once per server process and answers a listed address
// with a permanent redirect before any routing, so an entry is written as the old address was, /el/… included. An entry
// matches its path exactly as written (letter case and trailing slash count), escaped or not; an entry whose address
// holds a query matches that query alone, and one without matches the path whatever the query. content:check refuses
// a list that cannot work as meant (lib/content/integrity/redirects.ts). The list is empty until the owner gives the
// current site's addresses (R-43).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RedirectsSchema } from "./schemas/site.ts";

export interface Redirect {
  readonly from: string;
  readonly to: string;
}

export interface RedirectTable {
  /** The page a request's path and query (location.search, "" or "?…") now stand at, or null. */
  lookup(pathname: string, search: string): string | null;
}

/** The redirects file, content-relative. */
export const REDIRECTS_FILE = "site/redirects.json";

/** The address as a reader writes it, Greek letters unescaped; null when it cannot be decoded. */
function decoded(address: string): string | null {
  try {
    return decodeURI(address);
  } catch {
    return null;
  }
}

/** The lookup over a list of entries; the first entry for an address wins (content:check refuses a second). */
export function redirectTable(entries: readonly Redirect[]): RedirectTable {
  const byAddress = new Map<string, string>();
  for (const { from, to } of entries) {
    const key = decoded(from) ?? from;
    if (!byAddress.has(key)) byAddress.set(key, to);
  }
  return {
    lookup(pathname, search) {
      const path = decoded(pathname);
      if (path === null) return null;
      const query = decoded(search) ?? search;
      return (query === "" ? undefined : byAddress.get(`${path}${query}`)) ?? byAddress.get(path) ?? null;
    },
  };
}

/** The entries of site/redirects.json under a content folder: none when the file is absent; an invalid file is refused, naming it. */
export function redirectsIn(contentDir: string): readonly Redirect[] {
  const file = join(contentDir, REDIRECTS_FILE);
  if (!existsSync(file)) return [];
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${REDIRECTS_FILE}: is not valid JSON (${error instanceof Error ? error.message : String(error)})`, { cause: error });
  }
  const parsed = RedirectsSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`${REDIRECTS_FILE}: ${parsed.error.issues.map((issue) => `[${issue.path.join(".")}] ${issue.message}`).join("; ")}`);
  }
  return Object.freeze(parsed.data.map((entry) => Object.freeze({ from: entry.from, to: entry.to })));
}
