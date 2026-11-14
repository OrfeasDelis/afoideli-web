// The «Στη φωτογραφία» rows of the prototype's pages (round 11, task 2). The preview adapters (demo/props/shown.ts) link
// every row to "#", as the system's template does; in the prototype a row that leads nowhere is plain text. A row names a
// colour and surface of a collection ("Pierre Vive Morvan Noble"), which is never a page of its own (CLAUDE.md: one
// canonical page per collection), so it links to its collection's page when the prototype has one; any other row has no link.
import { demo } from "@/components/ds-preview/demo/data";
import type { ShownItem } from "@/components/ds/Shown";
import { COLLECTION_IDS, collectionHref } from "./nav";

/** The collections that have a page, longest name first so that the most specific name wins. */
const COLLECTION_PAGES = demo.collections
  .filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id))
  .map((collection) => ({ name: collection.name, href: collectionHref(collection.id) }))
  .sort((a, b) => b.name.length - a.name.length);

/** The page of the collection a row's product belongs to (the product name starts with the collection's whole name), or undefined. */
export function productPageHref(product: string): string | undefined {
  return COLLECTION_PAGES.find(({ name }) => product === name || product.startsWith(`${name} `))?.href;
}

/** The page the rows stand on, and the anchor of its range: a row of that page's own collection jumps there instead of reloading the page. */
export interface OwnPage {
  readonly href: string;
  readonly anchor: string;
}

/** The rows with the page of their collection as the link, or with no link at all; the rows given are not changed. */
export function withPageLinks(items: readonly ShownItem[], own?: OwnPage): readonly ShownItem[] {
  return items.map((item) => {
    const row = { role: item.role, product: item.product, ...(item.size === undefined ? {} : { size: item.size }) };
    const page = productPageHref(item.product);
    if (page === undefined) return row;
    return { ...row, href: page === own?.href ? own.anchor : page };
  });
}
