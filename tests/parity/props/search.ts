// tpl.searchPanel's and tpl.searchDrawer's arguments as the props of SearchPanel and SearchDrawer (step 1.9). The
// templates take the language, a query, the drawer's id and its open and inline forms; the behaviour reads its index
// from AfoiDeli.searchIndex. The ports take the index as a prop (step 3's SearchEntry list) and the address of the
// enquiry that the no-results line offers. Here the index is the system's own on the site's groups
// (tests/components/search/system-search.ts) and every link is "#", as the system writes its links. The option
// autofocus marks the field that the drawer focuses on opening (data-ad-autofocus), which the drawer port does through
// useDrawer's initialFocus instead, so it changes no prop.
import * as z from "zod";
import type { SearchDrawerProps, SearchPanelProps } from "@/components/ds/Search";
import { siteSearchIndex } from "../../components/search/system-search.ts";
import { Lang } from "./schemas.ts";

/** The address of «ρωτήστε έναν σύμβουλο», "#" as the system writes it. */
export const ADVISER_HREF = "#";

const SearchPanelArgs = z.tuple([z.strictObject({ lang: Lang, query: z.string().optional(), autofocus: z.boolean().optional() })]);

const SearchDrawerArgs = z.tuple([
  z.strictObject({
    lang: Lang,
    id: z.string(),
    open: z.boolean().optional(),
    inline: z.boolean().optional(),
    query: z.string().optional(),
  }),
]);

/** SearchPanel's props for one call of tpl.searchPanel(options). */
export function searchPanelProps(args: readonly unknown[]): SearchPanelProps {
  const [{ lang, query }] = SearchPanelArgs.parse(args);
  return { index: siteSearchIndex(lang), adviserHref: ADVISER_HREF, defaultQuery: query };
}

/** SearchDrawer's props for one call of tpl.searchDrawer(options). */
export function searchDrawerProps(args: readonly unknown[]): SearchDrawerProps {
  const [{ lang, id, open, inline, query }] = SearchDrawerArgs.parse(args);
  return { id, open, inline, index: siteSearchIndex(lang), adviserHref: ADVISER_HREF, defaultQuery: query };
}
