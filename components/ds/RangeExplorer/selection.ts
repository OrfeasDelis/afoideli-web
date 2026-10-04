// The range explorer's choice and what follows from it (step 1.9; tpl.explorer and bindExplorer in bundle.js): the first
// colour and surface, the records they name, the size rows with the colour's codes, and the saved selection. The
// RangeExplorer README: show only the combinations the source lists, and save the exact colour and surface.
import type { SavedItem } from "@/components/ds/behaviour";
import type { FormatMatrixRow } from "@/components/ds/FormatMatrix";
import type { ImageView } from "@/components/ds/types";
import type { FormatRowView } from "./FormatRows";

/** A colour of the range, by its id; its name exactly as the manufacturer writes it. */
export interface ExplorerColour {
  readonly id: string;
  readonly name: string;
}

/** A surface of the range: its name as the manufacturer writes it and its one-line description, "" when it has none. */
export interface ExplorerSurface {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

/** A documented size row of a surface, as a view gives it, with the supplier's code for each colour that has one. */
export interface ExplorerFormatRow extends FormatMatrixRow {
  readonly codes: Readonly<Record<string, string | undefined>>;
}

/** A colour and a surface chosen together. */
export interface ExplorerChoice {
  readonly colour: ExplorerColour;
  readonly surface: ExplorerSurface;
}

/** The range a selection belongs to: the collection's id, name, brand and page. */
export interface SelectionRange {
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly href: string;
}

function byId<T extends { readonly id: string }>(list: readonly T[], id: string, what: string): T {
  const found = list.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`The range has no ${what} ${id}`);
  return found;
}

/**
 * The ids chosen first: the view's, else the first colour and the first surface. Throws on a range without colours or
 * surfaces, which has nothing to explore, and on a first choice the range does not have.
 */
export function initialChoice(
  colours: readonly ExplorerColour[],
  surfaces: readonly ExplorerSurface[],
  colour?: string,
  surface?: string,
): { readonly colour: string; readonly surface: string } {
  if (colours.length === 0) throw new Error("A range explorer needs at least one colour");
  if (surfaces.length === 0) throw new Error("A range explorer needs at least one surface");
  return {
    colour: byId(colours, colour ?? colours[0].id, "colour").id,
    surface: byId(surfaces, surface ?? surfaces[0].id, "surface").id,
  };
}

/** The records of a chosen colour and surface; throws when the range lacks either. */
export function choiceOf(
  colours: readonly ExplorerColour[],
  surfaces: readonly ExplorerSurface[],
  colour: string,
  surface: string,
): ExplorerChoice {
  return { colour: byId(colours, colour, "colour"), surface: byId(surfaces, surface, "surface") };
}

/** A surface's size rows with the chosen colour's code, as the list shows them. */
export function rowsFor(rows: readonly ExplorerFormatRow[] | undefined, colour: string): readonly FormatRowView[] {
  return (rows ?? []).map(({ codes, ...row }) => {
    const code = codes[colour];
    return code === undefined ? row : { ...row, code };
  });
}

/**
 * What the save button saves: the exact colour and surface of the range («Pierre Vive Loire Noble», «Loire · Noble»),
 * with the range's page and the pair's material swatch, a path on this site, when there is one.
 */
export function selectionItem(range: SelectionRange, { colour, surface }: ExplorerChoice, swatch: ImageView): SavedItem {
  const item: SavedItem = {
    id: `${range.id}-${colour.id}-${surface.id}`,
    kind: "selection",
    name: `${range.name} ${colour.name} ${surface.name}`,
    brand: range.brand,
    href: range.href,
    sel: `${colour.name} · ${surface.name}`,
  };
  return swatch?.src ? { ...item, image: swatch.src } : item;
}
