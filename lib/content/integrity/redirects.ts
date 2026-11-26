// The redirects' integrity: content:check refuses a list that proxy.ts could not apply as meant
// (lib/content/redirects.ts). An address leads to one page; an entry never leads to itself, nor to another redirected
// address (one hop, never a chain); an address never holds a #, whose part after it never reaches the server; the agent
// API's and Next.js's own addresses are never redirected, since the proxy does not see the one and must not move the
// other; and no entry takes the address of a page the site serves (a page of the site's own, a record's page or a
// category's, in either language), since the proxy redirects before any page answers. A space's page is built from
// code (components/pages/spaces.ts), not from content, and is not checked here.
import { LOCALES, PAGE_KEYS, ROUTED_TYPES } from "../constants.ts";
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import { localizePath, pagePath, pathFor } from "../routes.ts";
import type { ContentSet } from "../source.ts";

/** A record's Greek address; none for a slug rule 1 refuses, which has no address. */
function recordPath(type: (typeof ROUTED_TYPES)[number], slug: string): readonly string[] {
  try {
    return [pathFor(type, slug, "el")];
  } catch {
    return [];
  }
}

/** Every address of a page the content gives the site, in both languages, as a reader writes it. */
function servedAddresses(content: ContentSet): ReadonlySet<string> {
  const greek = [
    ...PAGE_KEYS.map((key) => pagePath(key, "el")),
    ...ROUTED_TYPES.flatMap((type) => content.entities[type].flatMap((stored) => recordPath(type, stored.data.slug))),
    ...(content.categories?.data ?? []).flatMap((category) => [`/categories/${category.id}`, ...category.subs.map((sub) => `/categories/${category.id}/${sub.id}`)]),
  ];
  return new Set(greek.flatMap((path) => LOCALES.map((locale) => localizePath(path, locale))));
}

/** The address without its query, decoded as the proxy reads it. */
function pathOf(address: string): string {
  const path = address.split("?")[0] ?? address;
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

const UNREACHED = [/^\/api(?:\/|$)/u, /^\/_next\//u, /^\/_vercel\//u];

export function checkRedirects(content: ContentSet): Problem[] {
  if (content.redirects === null) return [];
  const { file, data } = content.redirects;
  const served = servedAddresses(content);
  const froms = data.map((entry) => entry.from);
  return data.flatMap((entry, index): Problem[] => {
    const own = (field: "from" | "to", message: string): Problem => problem(file, [index, field], "redirect", message);
    const path = pathOf(entry.from);
    return [
      ...(froms.indexOf(entry.from) < index ? [own("from", `"${entry.from}" is redirected by an earlier entry: each address leads to one page`)] : []),
      ...(entry.from.includes("#") ? [own("from", "holds a #: the part after it never reaches the server, so the entry would match nothing")] : []),
      ...(UNREACHED.some((pattern) => pattern.test(path)) ? [own("from", `"${entry.from}" is an address of the agent API or of Next.js's own files, which no redirect reaches`)] : []),
      ...(!entry.from.includes("?") && served.has(path) ? [own("from", `"${entry.from}" is a page of the site: a redirect would hide it`)] : []),
      ...(entry.to === entry.from ? [own("to", "leads to its own address: the browser would go round in a loop")] : []),
      ...(entry.to !== entry.from && froms.includes(entry.to) ? [own("to", `"${entry.to}" is itself redirected: lead straight to the page it ends at`)] : []),
    ];
  });
}
