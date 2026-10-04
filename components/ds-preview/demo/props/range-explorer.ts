// tpl.explorer's and tpl.formatRows' arguments as RangeExplorer's and FormatRows' props (step 1.9). The templates read
// the system's Collection: its colours; its surfaces, each naming the material image it shows (`image`); its size rows
// by surface, with a code per colour, each thickness formatted by mm(); and its material images by colour and surface
// image. The components take a view: names and descriptions in the page's language; the rows with their thickness
// formatted and their anti-slip version named as the record names it (FormatMatrix's adapter, reused); the material
// images by colour and surface id (SITE_PLAN.md 2.7 item 4: the close-up comes from material and Surface.image is
// dropped); and the legend as the record would hold it, here the text tpl.explorer writes literally, which the
// register keeps as content (template:explorer:legend). The range's page, which the saved selection carries, is "#",
// as the template's links lead (SITE_PLAN.md 4.7): the preview route links no page of the site, and the saved list
// drops an item that leads to "#" when the next page loads (DECISIONS.md 1.8, saved list), so a selection saved here
// never reaches the Shortlist preview loaded after it.
import * as z from "zod";
import type { ExplorerFormatRow, ExplorerMaterial, FormatRowView, RangeExplorerProps } from "@/components/ds/RangeExplorer";
import { demoImage } from "../assets";
import { brandName, localize, type Lang } from "../data";
import { Lang as LangOption, Localized } from "../schemas";
import { registeredText } from "../words";
import { formatMatrixProps } from "./format-matrix";

const SizeRow = z.object({
  format: z.string(),
  thickness: z.number(),
  codes: z.record(z.string(), z.string()),
  grip: z.boolean().optional(),
  label: z.string().optional(),
});

type SizeRow = z.infer<typeof SizeRow>;

/** The fields of the system's Collection that tpl.explorer reads. */
const ExplorerCollection = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  colours: z.array(z.object({ id: z.string(), name: z.string() })),
  surfaces: z.array(z.object({ id: z.string(), name: z.string(), desc: Localized.optional(), image: z.string() })),
  formats: z.record(z.string(), z.array(SizeRow)),
  material: z.record(z.string(), z.record(z.string(), z.object({ src: z.string(), swatch: z.string() }))),
});

type ExplorerCollection = z.infer<typeof ExplorerCollection>;

const ExplorerArgs = z.tuple([
  ExplorerCollection,
  z.strictObject({ lang: LangOption, colour: z.string().optional(), surface: z.string().optional() }),
]);

const FormatRowsArgs = z.tuple([z.object({ formats: z.record(z.string(), z.array(SizeRow)) }), z.string(), z.string(), LangOption]);

/** tpl.explorer's surface when none is asked for: Pierre Vive's first, written into the template. */
const TEMPLATE_SURFACE = "noble";

/** A surface's size rows as a view gives them: printed values, the thickness formatted, the codes by colour. */
function viewRows(rows: readonly SizeRow[], lang: Lang): readonly ExplorerFormatRow[] {
  const { formats } = formatMatrixProps([{ surfaces: [{ id: "rows", name: "rows" }], formats: { rows } }, { lang }]);
  return (formats.rows ?? []).map((row, index) => ({ ...row, codes: rows[index].codes }));
}

/** The material images by colour and surface id, each surface reading the images its `image` names. */
function materialBySurface(collection: ExplorerCollection): RangeExplorerProps["material"] {
  const forColour = (colourId: string): Readonly<Record<string, ExplorerMaterial | undefined>> =>
    Object.fromEntries(
      collection.surfaces.map((surface) => {
        const images = collection.material[colourId]?.[surface.image];
        return [surface.id, images && { closeUp: demoImage(images.src, ""), swatch: demoImage(images.swatch, "") }];
      }),
    );
  return Object.fromEntries(collection.colours.map((colour) => [colour.id, forColour(colour.id)]));
}

/** RangeExplorer's props for one call of tpl.explorer(collection, { lang, colour, surface }). */
export function explorerProps(args: readonly unknown[]): RangeExplorerProps {
  const [collection, { lang, colour, surface }] = ExplorerArgs.parse(args);
  return {
    id: collection.id,
    name: collection.name,
    brand: brandName(collection.brand),
    href: "#",
    colours: collection.colours.map(({ id, name }) => ({ id, name })),
    surfaces: collection.surfaces.map(({ id, name, desc }) => ({ id, name, description: localize(desc, lang) })),
    formats: Object.fromEntries(Object.entries(collection.formats).map(([surfaceId, rows]) => [surfaceId, viewRows(rows, lang)])),
    material: materialBySurface(collection),
    legend: registeredText("template:explorer:legend", lang),
    defaultColour: colour,
    defaultSurface: surface ?? TEMPLATE_SURFACE,
  };
}

/** FormatRows' props for one call of tpl.formatRows(collection, colour, surface, lang): the rows with the colour's code. */
export function formatRowsProps(args: readonly unknown[]): { readonly rows: readonly FormatRowView[] } {
  const [{ formats }, colour, surface, lang] = FormatRowsArgs.parse(args);
  return { rows: viewRows(formats[surface] ?? [], lang).map(({ codes, ...row }) => ({ ...row, code: codes[colour] })) };
}
