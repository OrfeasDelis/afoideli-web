// tpl.searchPanel's and tpl.searchDrawer's arguments as the props of SearchPanel and SearchDrawer. The templates take
// the language, a query, the drawer's id and its open and inline forms; the behaviour reads its index from
// AfoiDeli.searchIndex. The site's components take the index as a prop (a SearchEntry list, as the site's search gives
// it) and the address of the enquiry that the no-results line offers. Here the index is the demo's on the site's groups
// (search.ts) and every link is "#", as the package writes its links. The option autofocus marks the field that the
// drawer focuses on opening (data-ad-autofocus), which the site's drawer does through useDrawer's initialFocus instead,
// so it changes no prop.
import * as z from "zod";
import type { SearchDrawerProps, SearchPanelProps } from "@/components/ui/Search";
import { Lang } from "../schemas";
import { demoSearchIndex } from "../search";

/** The address of «ρωτήστε έναν σύμβουλο», "#" as the package writes it. */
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
  return { index: demoSearchIndex(lang), adviserHref: ADVISER_HREF, defaultQuery: query };
}

/** SearchDrawer's props for one call of tpl.searchDrawer(options). */
export function searchDrawerProps(args: readonly unknown[]): SearchDrawerProps {
  const [{ lang, id, open, inline, query }] = SearchDrawerArgs.parse(args);
  return { id, open, inline, index: demoSearchIndex(lang), adviserHref: ADVISER_HREF, defaultQuery: query };
}
