// tpl.backlink's arguments as BackLink's props (step 1.7): the name of the page above and, when given, the caption
// the template writes beside it. The template's link leads to "#"; a view gives the page's final address.
import * as z from "zod";
import type { BackLinkProps } from "@/components/ds/BackLink";

const BackLinkArgs = z.tuple([z.string(), z.string().optional()]);

/** BackLink's props for one call of tpl.backlink(label, extra). */
export function backLinkProps(args: readonly unknown[]): BackLinkProps {
  const [label, extra] = BackLinkArgs.parse(args);
  return extra === undefined ? { href: "#", children: label } : { href: "#", children: label, caption: extra };
}
