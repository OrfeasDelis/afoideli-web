// The «Στη φωτογραφία» rows of the demo's product pages (demo-product-view.ts), in the review stage only, and removed
// with the demo at launch. The preview route's adapters (components/ds-preview/demo/props/shown.ts) link every row to
// "#", as the original template does; on the site a row that leads nowhere is plain text. A row names a colour and
// surface of a collection ("Pierre Vive Morvan Noble"), which is never a page of its own (the content rules give each
// collection one canonical page), so it links to its collection's page when the site has one, in the page's language;
// any other row has no link.
import { demo } from "@/components/ds-preview/demo/data";
import type { ShownItem } from "@/components/ui/Shown";
import type { Locale } from "@/lib/content/constants";
import { collectionHref } from "./demo-addresses";
import { isSoon } from "./nav";

/** The demo collections that have a page (the page of the record that stands for each), longest name first so that the most specific name wins. */
const COLLECTION_PAGES = demo.collections
  .map((collection) => ({ name: collection.name, id: collection.id }))
  .filter((page) => !isSoon(collectionHref(page.id, "el")))
  .sort((a, b) => b.name.length - a.name.length);

/** The page of the collection a row's product belongs to (the product name starts with the collection's whole name), in the page's language, or undefined. */
export function productPageHref(product: string, locale: Locale): string | undefined {
  const page = COLLECTION_PAGES.find(({ name }) => product === name || product.startsWith(`${name} `));
  return page === undefined ? undefined : collectionHref(page.id, locale);
}

/** The page the rows stand on, and the anchor of its range: a row of that page's own collection jumps there instead of reloading the page. */
export interface OwnPage {
  readonly href: string;
  readonly anchor: string;
}

/** The rows with the page of their collection as the link, or with no link at all; the rows given are not changed. */
export function withPageLinks(items: readonly ShownItem[], locale: Locale, own?: OwnPage): readonly ShownItem[] {
  return items.map((item) => {
    const row = { role: item.role, product: item.product, ...(item.size === undefined ? {} : { size: item.size }) };
    const page = productPageHref(item.product, locale);
    if (page === undefined) return row;
    return { ...row, href: page === own?.href ? own.anchor : page };
  });
}
