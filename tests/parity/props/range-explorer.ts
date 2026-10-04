// tpl.explorer's and tpl.formatRows' arguments as RangeExplorer's and FormatRows' props, and the system's explorer after
// a visitor's actions (step 1.9). The templates read the system's Collection: its colours; its surfaces, each naming the
// material image it shows (`image`); its size rows by surface, with a code per colour, each thickness formatted by mm();
// and its material images by colour and surface image. The components take a view: names and descriptions in the
// page's language; the rows with their thickness formatted and their anti-slip version named as the record names it
// (FormatMatrix's adapter, reused); the material images by colour and surface id (SITE_PLAN.md 2.7 item 4: the close-up
// comes from material and Surface.image is dropped); and the legend as the record would hold it, here the text
// tpl.explorer writes literally, which the register keeps as content (template:explorer:legend). No colour or font
// literal appears here: npm run verify scans tests too.
import * as z from "zod";
import type { ExplorerFormatRow, ExplorerMaterial, FormatRowView, RangeExplorerProps } from "@/components/ds/RangeExplorer";
import { brandName, loadAfoiDeli, localize, registeredText } from "../component-parity.ts";
import { formatMatrixProps } from "./format-matrix.ts";
import { demoImage } from "./image.ts";
import { itemPage } from "./save-button.ts";
import { Lang, Localized } from "./schemas.ts";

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
  z.strictObject({ lang: Lang, colour: z.string().optional(), surface: z.string().optional() }),
]);

const FormatRowsArgs = z.tuple([z.object({ formats: z.record(z.string(), z.array(SizeRow)) }), z.string(), z.string(), Lang]);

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
    href: itemPage(collection.id),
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

/** What a test does to the system's mounted explorer, through the system's own DOM. */
export type ExplorerAction = (explorer: Element) => void;

/** The two radio groups: the colour swatches and the surface control. */
export type ExplorerGroup = "colour" | "surface";

const GROUP: Readonly<Record<ExplorerGroup, string>> = { colour: "[data-ad-swatches]", surface: "[data-ad-segmented]" };

function find<E extends Element>(root: Element, selector: string): E {
  const element = root.querySelector<E>(selector);
  if (element === null) throw new Error(`Nothing in the system's explorer matches ${selector}`);
  return element;
}

/**
 * Chooses an option of a group with a click, as bindRadios reads it. An arrow key chooses the radio it reaches the same
 * way (select()); bindRadios finds the radios by their layout, which jsdom does not compute, so tests click instead.
 */
export function choose(group: ExplorerGroup, value: string): ExplorerAction {
  return (explorer) => find<HTMLElement>(explorer, `${GROUP[group]} [data-value="${value}"]`).click();
}

/** Clicks the explorer's save button: the selection is saved, or removed again. */
export const save: ExplorerAction = (explorer) => find<HTMLElement>(explorer, "[data-ad-save]").click();

/** tpl.explorer(collection, options) mounted and initialised in a bundle window of its own, after the actions. */
export function mountedExplorer(args: readonly unknown[], actions: readonly ExplorerAction[] = []): string {
  const bundle = loadAfoiDeli();
  try {
    const html = bundle.api.tpl.explorer?.(...args);
    if (typeof html !== "string") throw new Error("AfoiDeli.tpl.explorer did not render markup");
    const host = bundle.document.createElement("div");
    bundle.document.body.append(host);
    bundle.api.mount(host, html);
    const explorer = find(host, ".ad-explorer");
    actions.forEach((act) => act(explorer));
    return explorer.outerHTML;
  } finally {
    bundle.close();
  }
}
