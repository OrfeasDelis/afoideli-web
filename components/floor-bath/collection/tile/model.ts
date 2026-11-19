// The tile layout's rules (round 15), pure and tested (tests/floor-bath/collection-tile-model.test.ts). The tile page
// follows the order of the reference collection page the user chose (product-pages-drafts/tile-schema.html), drawn in this
// site's own design: an opener on the hero photograph, the about split, a wide band, a row of photographs, the range band,
// files and showrooms, similar collections. These rules decide which photograph goes where (each file once), what the
// about split says, which tabs the range band has and what its slabs show, the page index, and which other collections
// the page offers. A part renders only when the record has data for it; nothing branches on a slug or a brand.
import type { SwatchOption } from "@/components/ds/Swatch";
import type { CollectionView, ImageView, LinkView } from "@/lib/content";
import { documentsLabel, familyOf, optionsWord, productUnits, rangeTitle, showsExplorer, showsSizes, type Family, type HeadStatements } from "../model";

const ABOUT_TITLE = "Η συλλογή";
const PHOTOS_TITLE = "Φωτογραφίες";
const SURFACES_TITLE = "Επιφάνειες";
const SIZES_TITLE = "Μεγέθη και πάχη";
const CONFIGURATOR_TITLE = "Διαμόρφωση";
export const SIMILAR_TITLE = "Παρόμοιες συλλογές";

// ---------------------------------------------------------------- the photographs

/** A photograph at least this much wider than tall suits the wide band: a 21:9 crop keeps most of it. */
export const BAND_MIN_RATIO = 1.3;

export function suitsBand(image: ImageView): boolean {
  return image.width >= image.height * BAND_MIN_RATIO;
}

/** Where each of the record's photographs goes on the tile page; each file once. */
export interface TilePhotos {
  /** The hero, to the window's edges; null when the record has none. */
  readonly opener: ImageView | null;
  /** None, one, or the last two as a pair: never one left alone in a row. */
  readonly about: readonly ImageView[];
  readonly band: ImageView | null;
  /** None, or two and more. */
  readonly gallery: readonly ImageView[];
}

function unique(images: readonly (ImageView | null | undefined)[]): readonly ImageView[] {
  return images.reduce<readonly ImageView[]>((kept, image) => (image == null || kept.some((other) => other.src === image.src) ? kept : [...kept, image]), []);
}

const without = (images: readonly ImageView[], ...taken: readonly (ImageView | null | undefined)[]): readonly ImageView[] =>
  images.filter((image) => !taken.some((other) => other?.src === image.src));

/**
 * The hero opens the page. The about split takes the editorial's own photograph when the record has an editorial, else
 * the first portrait-shaped photograph; the band takes the wide photograph, else another, only when it is landscape
 * (suitsBand); the rest form the row. One photograph left over joins the about split as a pair rather than stand alone.
 */
export function tilePhotos(view: CollectionView): TilePhotos {
  const opener = view.media.hero;
  const editorial = view.editorial?.image ?? null;
  const pool = without(unique([...(view.media.portraits ?? []), view.media.wide, view.media.card, editorial]), opener);
  const chosen = pool.find((image) => image.src === editorial?.src) ?? pool.find((image) => !suitsBand(image));
  const band = without(unique([view.media.wide, ...pool]), opener, chosen).find(suitsBand) ?? null;
  const lead = chosen ?? without(pool, band)[0];
  if (lead === undefined) return { opener, about: [], band, gallery: [] };
  const rest = without(pool, lead, band);
  return rest.length === 1 ? { opener, about: [lead, ...rest], band, gallery: [] } : { opener, about: [lead], band, gallery: rest };
}

// ---------------------------------------------------------------- the about split

/** The about split's words: the record's editorial, or the collection's own heading with no text of its own. */
export interface AboutText {
  readonly kicker?: string;
  readonly title: string;
  readonly body?: string;
  readonly link?: LinkView;
}

export function aboutText(view: CollectionView): AboutText {
  const editorial = view.editorial;
  if (editorial === undefined) return { title: ABOUT_TITLE };
  return {
    ...(editorial.eyebrow === undefined || editorial.eyebrow === "" ? {} : { kicker: editorial.eyebrow }),
    title: editorial.title,
    body: editorial.body,
    ...(editorial.link === undefined ? {} : { link: editorial.link }),
  };
}

/** The about split shows when it has a photograph, the editorial, a fact sentence, a fact, or the line on what is missing. */
export function showsAbout(view: CollectionView, photos: TilePhotos, statements: HeadStatements, note: string | undefined): boolean {
  return photos.about.length > 0 || view.editorial !== undefined || statements.notes.length > 0 || statements.facts.length > 0 || note !== undefined;
}

// ---------------------------------------------------------------- the range band

export type RangeTabId = "colours" | "surfaces" | "sizes";

export interface RangeTab {
  readonly id: RangeTabId;
  readonly label: string;
}

/**
 * The band's tabs, in order, for what the record has: its options (with the surfaces and the sizes with codes of the
 * chosen pair when material images tie colours to surfaces, as the range explorer does); its surfaces, when no such
 * detail names them; and the sizes and thicknesses by surface (the format matrix, by the standard template's rule).
 */
export function rangeTabs(view: CollectionView, family: Family): readonly RangeTab[] {
  const tabs: readonly (RangeTab | null)[] = [
    view.colours.length > 0 ? { id: "colours", label: optionsWord(view, family) } : null,
    view.surfaces.length > 0 && !showsExplorer(view, family) ? { id: "surfaces", label: SURFACES_TITLE } : null,
    showsSizes(view, family) ? { id: "sizes", label: SIZES_TITLE } : null,
  ];
  return tabs.filter((tab): tab is RangeTab => tab !== null);
}

/** The band's heading: the options' (and surfaces') title, else the surfaces' or the sizes' own. */
export function rangeHeading(view: CollectionView, family: Family): string {
  if (view.colours.length > 0) return rangeTitle(view, family);
  return view.surfaces.length > 0 ? SURFACES_TITLE : SIZES_TITLE;
}

/** A slab's image size for next/image: the frame (CSS, 4:5) sizes it, the file keeps its own pixels. */
const SLAB = { width: 960, height: 1200 } as const;

/**
 * The colours as slabs: on a chosen surface, each colour's material image for that pair (the close-up, else the pair's
 * swatch, else nothing, which the frame shows as missing); with no surface to choose, each colour's own swatch. The
 * record's three option states and notes stay with each colour.
 */
export function slabOptions(view: CollectionView, surface: string | null): readonly SwatchOption[] {
  return view.colours.map((colour) => {
    const pair = surface === null ? undefined : view.material[colour.id]?.[surface];
    const src = surface === null ? colour.swatch : (pair?.src ?? pair?.swatch ?? null);
    return {
      value: colour.id,
      name: colour.name,
      swatch: src === null ? null : { src, ...SLAB, alt: "" },
      status: colour.status,
      ...(colour.note === undefined ? {} : { note: colour.note }),
    };
  });
}

/** The tab a key moves to from tab `index` of `count`: arrows step and wrap, Home and End go to the ends; null for any other key. */
export function tabKeyTarget(key: string, index: number, count: number): number | null {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

// ---------------------------------------------------------------- the row of photographs

/** What the row reports of itself. */
export interface RowMeasure {
  readonly scrollLeft: number;
  readonly clientWidth: number;
  readonly scrollWidth: number;
}

/** Whether the row overflows, and whether it stands at its start or its end. */
export interface RowEdges {
  readonly overflows: boolean;
  readonly atStart: boolean;
  readonly atEnd: boolean;
}

/** The browser's scroll positions are fractional: a pixel either way still counts as the end. */
const EDGE_TOLERANCE = 1;

export function rowEdges({ scrollLeft, clientWidth, scrollWidth }: RowMeasure): RowEdges {
  return {
    overflows: scrollWidth > clientWidth + EDGE_TOLERANCE,
    atStart: scrollLeft <= EDGE_TOLERANCE,
    atEnd: scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE,
  };
}

// ---------------------------------------------------------------- the page index

export type TileSectionId = "about" | "photos" | "range" | "products" | "configurator" | "documents" | "similar";

/** The tile page's sections, in its one order, after the opener and before the enquiry band. */
export const TILE_SECTION_ORDER: readonly TileSectionId[] = ["about", "photos", "range", "products", "configurator", "documents", "similar"];

export interface TileSectionEntry {
  readonly id: TileSectionId;
  readonly label: string;
}

/** What the page shows that the record alone does not decide: the photographs' and the slots' parts. */
export interface TilePresence {
  readonly about: boolean;
  readonly photos: boolean;
  readonly configurator: boolean;
  readonly similar: boolean;
}

/** The sections the page shows, in the one order, with the page index's labels. */
export function tileSections(view: CollectionView, presence: TilePresence): readonly TileSectionEntry[] {
  const family = familyOf(view.category);
  const [range] = rangeTabs(view, family);
  const labels: Readonly<Record<TileSectionId, string | null>> = {
    about: presence.about ? ABOUT_TITLE : null,
    photos: presence.photos ? PHOTOS_TITLE : null,
    range: range === undefined ? null : range.label,
    products: view.products.items.length > 0 ? productUnits(family).title : null,
    configurator: presence.configurator ? CONFIGURATOR_TITLE : null,
    documents: view.downloads.length > 0 || view.technical !== undefined ? documentsLabel(view) : null,
    similar: presence.similar ? SIMILAR_TITLE : null,
  };
  return TILE_SECTION_ORDER.flatMap((id) => {
    const label = labels[id];
    return label === null ? [] : [{ id, label }];
  });
}

// ---------------------------------------------------------------- similar collections

/** How many other collections the page offers at most. */
export const SIMILAR_LIMIT = 4;

/** Up to `limit` other collections of the record's category, those of its own sub-category first, each in the given order. */
export function similarCollections(view: CollectionView, candidates: readonly CollectionView[], limit: number = SIMILAR_LIMIT): readonly CollectionView[] {
  if (view.category === null) return [];
  const others = candidates.filter((candidate) => candidate.category === view.category && candidate.slug !== view.slug);
  const same = view.sub === null ? [] : others.filter((candidate) => candidate.sub === view.sub);
  return [...same, ...others.filter((candidate) => !same.includes(candidate))].slice(0, limit);
}
