// tpl.formatMatrix's arguments as FormatMatrix's props (step 1.7). The template reads a collection's surfaces and size
// rows and formats each thickness with its mm(); the component takes the rows as a view gives them: the thickness
// already formatted for the language with its unit, and the anti-slip version named as the record names it, here the
// system's own «Grip». The legend is no argument: the template writes Pierre Vive's legend literally, while the
// component writes the record's formatLegend (DECISIONS.md 1.6), so every call gets Pierre Vive's legend as its record
// would hold it.
import * as z from "zod";
import type { FormatLegendItem, FormatMatrixProps, FormatMatrixRow } from "@/components/ds/FormatMatrix";
import { contentWord } from "../words";
import { LangOption, type Lang } from "../schemas";

const SizeRow = z.object({
  format: z.string(),
  thickness: z.number(),
  grip: z.boolean().optional(),
  label: z.string().optional(),
});

type SizeRow = z.infer<typeof SizeRow>;

/** The template's arguments: the collection, read for its surfaces and size rows only, and the language. */
const FormatMatrixArgs = z.tuple([
  z.object({
    surfaces: z.array(z.object({ id: z.string(), name: z.string() })),
    formats: z.record(z.string(), z.array(SizeRow)),
  }),
  LangOption,
]);

/**
 * Pierre Vive's legend as its formatLegend would hold it: the two badges and the note tpl.formatMatrix writes. The
 * template writes the badge «9 mm» with a plain space, where its mm() writes a non-breaking one; the comparison keeps
 * the template's, and the site's content writes units with a non-breaking space (CLAUDE.md).
 */
export const PIERRE_VIVE_LEGEND: Readonly<Record<Lang, readonly FormatLegendItem[]>> = {
  el: [
    { badge: "9 mm", meaning: "διαθέσιμο πάχος" },
    { badge: "Grip", meaning: "αντιολισθηρή εκδοχή" },
    { meaning: "Κάθε μέγεθος διατίθεται και στα τέσσερα χρώματα (πίνακες κωδικών κατασκευαστή)." },
  ],
  en: [
    { badge: "9 mm", meaning: "thickness offered" },
    { badge: "Grip", meaning: "anti-slip version" },
    { meaning: "Every size is offered in all four colours (supplier code tables)." },
  ],
};

/** The system's mm(n, lang): the number with the language's decimal separator, a non-breaking space, then mm. */
export function millimetres(value: number | string, lang: Lang): string {
  return `${String(value).replace(".", lang === "en" ? "." : ",")} mm`;
}

/** FormatMatrix's props for one call of tpl.formatMatrix(collection, { lang }), with Pierre Vive's legend. */
export function formatMatrixProps(args: readonly unknown[]): FormatMatrixProps {
  const [{ surfaces, formats }, { lang }] = FormatMatrixArgs.parse(args);
  // The system's name for a supplier's anti-slip rows, which the site reads from the record instead.
  const grip = contentWord(lang, "grip");
  const view = (row: SizeRow): FormatMatrixRow => ({
    format: row.format,
    thickness: millimetres(row.thickness, lang),
    grip: row.grip ? grip : undefined,
    label: row.label,
  });
  return {
    surfaces,
    formats: Object.fromEntries(Object.entries(formats).map(([surface, rows]) => [surface, rows.map(view)])),
    legend: PIERRE_VIVE_LEGEND[lang],
  };
}
