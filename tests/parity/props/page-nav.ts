// tpl.pageNav's arguments as PageNav's props: the index's entries, each a fragment of the page and its label. The
// template's language argument chooses its own label; the component reads that label from messages
// (tpl.pageNav.label) in the page's language, so the argument is checked and not passed on.
import * as z from "zod";
import type { PageNavProps } from "@/components/ui/PageNav";
import { Lang } from "@/components/ds-preview/demo/schemas";

const PageNavArgs = z.tuple([z.array(z.tuple([z.templateLiteral(["#", z.string()]), z.string()])), Lang]);

/** PageNav's props for one call of tpl.pageNav(items, lang). */
export function pageNavProps(args: readonly unknown[]): PageNavProps {
  const [items] = PageNavArgs.parse(args);
  return { items: items.map(([href, label]) => ({ href, label })) };
}
