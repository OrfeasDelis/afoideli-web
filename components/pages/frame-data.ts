// The frame's catalogue: what PageFrame.tsx asks of the catalogue for every page, which sub-categories hold something
// (the menu panel and the footer leave out the others) and the search document's address, computed once per server
// process and language rather than on every page, since every page is rendered for its request and the work grows with
// the catalogue. Both depend on the content alone: it is read once per process and frozen, and the stage is fixed for
// the process, so they change only with a new process, which is how a publish reaches the site (npm run serve). Nothing
// of a visitor's request goes into them. A failed computation is not kept, so the next page tries again.
import type { Locale } from "@/lib/content/constants";
import { subShown } from "./catalogue-records";
import type { SubShown } from "./nav";
import { siteSearchHref } from "./site-search";

/** What the frame shows of the catalogue on every page of a language. */
export interface FrameCatalogue {
  /** Whether a sub-category holds something the site lists. */
  readonly shown: SubShown;
  /**
   * The search document's address: the header's and the menu's search fields load the document from it when first
   * used, so no page carries the list itself.
   */
  readonly searchIndexHref: string;
}

const computed = new Map<Locale, Promise<FrameCatalogue>>();

/** The frame's catalogue in a language: computed by the first page that asks, then the same for every page. */
export function frameCatalogue(locale: Locale): Promise<FrameCatalogue> {
  const known = computed.get(locale);
  if (known !== undefined) return known;
  const answer = Promise.all([subShown(locale), siteSearchHref(locale)]).then(([shown, searchIndexHref]): FrameCatalogue => ({ shown, searchIndexHref }));
  computed.set(locale, answer);
  answer.catch(() => computed.delete(locale));
  return answer;
}
