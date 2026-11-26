// tpl.specs' and tpl.techTable's arguments as the props of SpecTable's two formats: the key facts and the technical
// table, with every label in the page's language and every value as the supplier prints it. The package's
// TechTable.source is optional; the site's is required (every technical table names its source), so a table without one
// fails here.
import * as z from "zod";
import type { KeyFactsProps, TechTableProps } from "@/components/ui/SpecTable";
import { localize } from "../data";
import { Lang, Localized } from "../schemas";

const SpecsArgs = z.tuple([
  z.array(z.object({ label: Localized, value: Localized })),
  z.strictObject({ lang: Lang.optional(), compact: z.boolean().optional() }),
]);

/** KeyFacts' props for one call of tpl.specs(rows, options). */
export function keyFactsProps(args: readonly unknown[]): KeyFactsProps {
  const [rows, options] = SpecsArgs.parse(args);
  const lang = options.lang ?? "el";
  return {
    rows: rows.map((row) => ({ label: localize(row.label, lang), value: localize(row.value, lang) })),
    compact: options.compact,
  };
}

/** The package's TechTable (design-system/vendor/components/index.d.ts), with the source line the site requires. */
const DemoTechTable = z.object({
  columns: z.array(z.string()),
  rows: z.array(
    z.object({ label: Localized, norm: z.string(), values: z.array(z.string()), span: z.boolean().optional() }),
  ),
  source: z.string(),
});

const TechTableArgs = z.tuple([DemoTechTable, z.strictObject({ lang: Lang.optional() })]);

/** TechTable's props for one call of tpl.techTable(table, options). */
export function techTableProps(args: readonly unknown[]): TechTableProps {
  const [table, options] = TechTableArgs.parse(args);
  const lang = options.lang ?? "el";
  return {
    columns: table.columns,
    rows: table.rows.map((row) => ({ label: localize(row.label, lang), norm: row.norm, values: row.values, span: row.span })),
    source: table.source,
  };
}
