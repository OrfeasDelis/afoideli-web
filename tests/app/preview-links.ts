// Where a link of the preview route may lead, for a page of the route in one language: "#", as the original design
// package's previews link; a fragment the page holds; a telephone, email or outside address; a file the build serves
// (/_next/, or the demo's document where Vite serves it under test); or a page of the route in the page's language. A
// path of the site (/products/highline) is not among them: the route links none. tests/app/ds-preview-pages.test.tsx
// applies it to the links a page renders, tests/app/ds-preview-props.test.tsx to every address the pages give the
// components.
import { PREVIEW_CATALOGUE, previewHref } from "../../components/ds-preview/index.ts";
import { DEMO_FILES } from "../../design-system/generated/demo-assets.ts";
import type { Locale } from "../../i18n/routing.ts";

/** The demo's documents, at the addresses their static imports give. */
const SERVED_DOCUMENTS: ReadonlySet<string> = new Set(Object.values(DEMO_FILES));

/** Whether an address leads somewhere from a page of the route in that language; `page` holds the page's fragments. */
export function leadsSomewhere(href: string, page: DocumentFragment, locale: Locale): boolean {
  if (href === "#") return true;
  if (href.startsWith("#")) return page.querySelector(`[id="${href.slice(1)}"]`) !== null;
  if (/^(?:tel|mailto|https):/.test(href) || href.startsWith("/_next/") || SERVED_DOCUMENTS.has(href)) return true;
  return href === previewHref(locale) || PREVIEW_CATALOGUE.some(({ name }) => href === previewHref(locale, name));
}
