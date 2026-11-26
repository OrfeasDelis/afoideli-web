// A configurator's selection lives in the address, so that a configuration can be reloaded or shared. These are the pure
// parts: reading a query string into a plain record and writing a patch back into it. The hook that holds them in the
// browser is use-query.ts.

export type Query = Readonly<Record<string, string>>;

/** The query string ("?a=1&b=2" or "a=1") as a plain record; a key given twice keeps its first value. */
export function parseQuery(search: string): Query {
  const entries: [string, string][] = [];
  const seen = new Set<string>();
  for (const [key, value] of new URLSearchParams(search)) {
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push([key, value]);
  }
  return Object.fromEntries(entries);
}

/**
 * Whether two queries hold the same keys with the same values, in any order: the exact readers (exactItaca, exactOcto)
 * use it so that an enquiry names a selection only when the data holds every value as given.
 */
export function sameQuery(a: Query, b: Query): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && b[key] === a[key]);
}

/**
 * The query string after a patch: a key given a value is set, a key given null is removed, every other key stays
 * (so a page's other parameters survive). The result starts with "?" and is "" when nothing is left.
 */
export function withQuery(search: string, patch: Readonly<Record<string, string | null>>): string {
  const next = new URLSearchParams(search);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  const text = next.toString();
  return text === "" ? "" : `?${text}`;
}
