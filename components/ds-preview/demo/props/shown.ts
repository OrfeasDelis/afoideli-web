// tpl.shown's arguments as Shown's props. The template takes the photograph's rows as the package's tuples, [role,
// product, size], and links every product to "#"; a view gives each row as an object, with the product's page when the
// row names a record (ImageView.shown in lib/content). The role stays the vocabulary's key: Shown words it from
// messages (ds.roles), as the template words it from its dictionary. The editorial split's and the composition's
// adapters read their rows the same way.
import * as z from "zod";
import type { ShownItem, ShownProps } from "@/components/ui/Shown";
import { LangOption } from "../schemas";

/**
 * The package's «Στη φωτογραφία» rows (design-system/vendor/components/index.d.ts, Image.shown): [role, product,
 * size], "" for no size.
 */
export const ShownRows = z.array(z.tuple([z.string(), z.string(), z.string()]));

const ShownArgs = z.tuple([ShownRows, LangOption]);

/** The rows as Shown's items: each keeps its role key and links its product to "#", as the template links it. */
export function shownItems(rows: z.infer<typeof ShownRows>): readonly ShownItem[] {
  return rows.map(([role, product, size]) => ({ role, product, size, href: "#" }));
}

/** Shown's props for one call of tpl.shown(list, { lang }). */
export function shownProps(args: readonly unknown[]): ShownProps {
  const [rows] = ShownArgs.parse(args);
  return { items: shownItems(rows) };
}
