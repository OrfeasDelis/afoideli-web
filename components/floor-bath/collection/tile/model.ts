// The tile layout's rules (round 15), pure and tested (tests/floor-bath/collection-tile-model.test.ts). The tile page
// follows the order of the reference collection page the user chose (product-pages-drafts/tile-schema.html), drawn in this
// site's own design: an opener on the hero photograph, the about split, a wide band, a row of photographs, the range band,
// files and showrooms, similar collections. These rules decide which photograph goes where (each file once), what the
// about split says, which tabs the range band has and what its slabs show, and the page index (the opener's shape, the
// row of photographs' edges and the similar collections are the shared parts' rules, ../shared/model.ts). A part renders
// only when the record has data for it; nothing branches on a slug or a brand. The page's words are messages, given in the
// page's language (TileWords, round 17).
import type { SwatchOption } from "@/components/ui/Swatch";
import type { Translate } from "@/components/site/i18n";
import { maxWidth, minWidth, PAGE_MAX, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { CollectionView, ImageView, LinkView, ProductCard } from "@/lib/content";
import { holdsThreeDElement } from "../fittings/model";
import { documentsLabel, familyOf, optionsWord, rangeTitle, showsExplorer, showsSizes, type Family, type HeadStatements, type ProductGrouping } from "../model";
import type { OpenerShape } from "../shared/model";

/** The tile page's words in the page's language: the site.collection and the site.common messages. */
export interface TileWords {
  readonly t: Translate;
  readonly common: Translate;
}

// ---------------------------------------------------------------- the photographs

/** A photograph at least this much wider than tall suits the wide band: a 21:9 crop keeps three quarters of its height. */
export const BAND_MIN_RATIO = 1.75;

export function suitsBand(image: ImageView): boolean {
  return image.width >= image.height * BAND_MIN_RATIO;
}

/**
 * The hero's slot, for next/image, by the opener's shape (openerShape, ../shared/model.ts): the window's width across it,
 * in the photograph's own shape; in the split, the 4:5 frame beside the panel, at most 40vw and 38.4rem wide from 761px,
 * the window's width on a phone (collection-tile-opener.css).
 */
export const OPENER_SIZES: Readonly<Record<OpenerShape, string>> = {
  wide: "100vw",
  split: sizes([[minWidth(1536), "615px"], [minWidth(PHONE_UP), "40vw"]], "100vw"),
};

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
 * Where the editorial's file also fills another slot, the editorial's view of it is kept: its caption and its rows name
 * what that photograph shows beside the editorial's words. Round 17, wave 5: a family that opens on no photograph
 * (`opens` false, natural materials) gives its hero to the other photographs, first among them, and opens on its name.
 */
export function tilePhotos(view: CollectionView, opens = true): TilePhotos {
  const opener = opens ? view.media.hero : null;
  const editorial = view.editorial?.image ?? null;
  const own = (image: ImageView): ImageView => (editorial !== null && image.src === editorial.src ? editorial : image);
  const hero = opens ? null : view.media.hero;
  const pool = without(unique([hero, ...(view.media.portraits ?? []), view.media.wide, view.media.card, editorial]), opener).map(own);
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

export function aboutText(view: CollectionView, words: TileWords): AboutText {
  const editorial = view.editorial;
  if (editorial === undefined) return { title: words.common("theCollection") };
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

/** A record's labels for its size, as Greek and English records write them. */
const SIZE_LABELS: readonly string[] = ["μέγεθος", "μεγέθη", "size", "sizes"];

/**
 * Round 17, wave 5: whether the sizes tab would only repeat the head: a collection of one element (single: "fold") whose
 * one size row the head states as its «Μέγεθος» key fact. A record that states its size nowhere else keeps the tab.
 */
function sizeInHead(view: CollectionView, family: Family): boolean {
  const rows = Object.values(view.formats).flat();
  const stated = view.keyFacts.some((fact) => SIZE_LABELS.includes(fact.label.toLocaleLowerCase("el")));
  return foldedProduct(view, family) !== null && rows.length === 1 && stated;
}

/**
 * The band's tabs, in order, for what the record has: its options (with the surfaces and the sizes with codes of the
 * chosen pair when material images tie colours to surfaces, as the range explorer does); its surfaces, when no such
 * detail names them; and the sizes and thicknesses by surface (the format matrix, by the standard template's rule),
 * unless the head already states the one size (sizeInHead).
 */
export function rangeTabs(view: CollectionView, family: Family, words: TileWords): readonly RangeTab[] {
  const { t } = words;
  const tabs: readonly (RangeTab | null)[] = [
    view.colours.length > 0 ? { id: "colours", label: optionsWord(view, family, t) } : null,
    view.surfaces.length > 0 && !showsExplorer(view, family) ? { id: "surfaces", label: t("surfaces") } : null,
    showsSizes(view, family) && !sizeInHead(view, family) ? { id: "sizes", label: t("sizesAndThicknesses") } : null,
  ];
  return tabs.filter((tab): tab is RangeTab => tab !== null);
}

/** The band's heading: the options' (and surfaces') title, else the surfaces' or the sizes' own. */
export function rangeHeading(view: CollectionView, family: Family, words: TileWords): string {
  const { t } = words;
  if (view.colours.length > 0) return rangeTitle(view, family, t);
  return view.surfaces.length > 0 ? t("surfaces") : t("sizesAndThicknesses");
}

/**
 * A slab's frame for next/image: the largest a slab is drawn, 13.5rem at 4:5 (collection-tile-range.css). The record
 * gives no pixel size for a material image, and the frame covers it, so the frame's own size is the honest one.
 */
const SLAB = { width: 216, height: 270 } as const;

/** A slab's slot: two to a row on a phone, at most 13.5rem (216px) anywhere else. Slabs lie far below the fold: lazy. */
export const SLAB_SIZES = sizes([[maxWidth(480), "50vw"]], "216px");

/**
 * The colours as slabs: on a chosen surface, each colour's material image for that pair (the close-up, else the pair's
 * swatch), else the colour's own picture (round 17, wave 3: a colour that has a picture shows it, never an empty frame);
 * with no surface to choose, each colour's own swatch. The record's three option states and notes stay with each colour.
 * Round 17, wave 3: where the surface's sizes carry codes, a colour none of them names is not offered on that surface (the
 * code table lists the combinations, CLAUDE.md), so its slab reads unavailable, with `notIn` naming the surface: the
 * system's stroke and words, a cue that is not colour alone. A colour the record already marks keeps its own state.
 */
export function slabOptions(view: CollectionView, surface: string | null, notIn: (surface: string) => string = (name) => name): readonly SwatchOption[] {
  const rows = surface === null ? [] : (view.formats[surface] ?? []);
  const coded = new Set(rows.flatMap((row) => Object.entries(row.codes ?? {}).flatMap(([colour, code]) => (code ? [colour] : []))));
  const surfaceName = view.surfaces.find((entry) => entry.id === surface)?.name ?? "";
  return view.colours.map((colour) => {
    const pair = surface === null ? undefined : view.material[colour.id]?.[surface];
    const src = (surface === null ? null : (pair?.src ?? pair?.swatch ?? null)) ?? colour.swatch;
    const offered = coded.size === 0 || coded.has(colour.id) || colour.status === "unavailable";
    const note = offered ? colour.note : notIn(surfaceName);
    return {
      value: colour.id,
      name: colour.name,
      swatch: src === null ? null : { src, ...SLAB, alt: "" },
      status: offered ? colour.status : "unavailable",
      ...(note === undefined ? {} : { note }),
    };
  });
}

/**
 * A slat's frame for next/image (round 17, wave 5): the system's widest frame, 21:9, at the largest a slat is drawn, a
 * third of the page's widest column; the picture is contained in it whole (collection-tile-range.css, .fb-tile-slats).
 */
const SLAT = { width: 504, height: 216 } as const;

/** A slat's slot: two to a row below 1051px, three from it, at most a third of the page's widest column. */
export const SLAT_SIZES = sizes([[minWidth(PAGE_MAX), "504px"], [minWidth(WIDE_UP), "32vw"]], "48vw");

/** The colours as slats: each colour's own picture, whole, with the record's states and notes (parquet). */
export function slatOptions(view: CollectionView): readonly SwatchOption[] {
  return slabOptions(view, null).map((option) => (option.swatch === null ? option : { ...option, swatch: { ...option.swatch, ...SLAT } }));
}

/** The tab a key moves to from tab `index` of `count`: arrows step and wrap, Home and End go to the ends; null for any other key. */
export function tabKeyTarget(key: string, index: number, count: number): number | null {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

// ---------------------------------------------------------------- the products

/**
 * Round 17, wave 5: the one product a family folds into the head (single: "fold", «Σκίαστρα»), when the collection holds
 * exactly one: a grid of one card would repeat the page, since the element is the collection. Null otherwise.
 */
export function foldedProduct(view: Pick<CollectionView, "products">, family: Family): ProductCard | null {
  const [only] = view.products.items;
  return family.single === "fold" && view.products.items.length === 1 && only !== undefined ? only : null;
}

/** A folded collection's statements: no count of products, since the collection is its one element. */
export function foldedStatements(statements: HeadStatements, t: Translate): HeadStatements {
  const count = t("products").toLocaleLowerCase("el");
  return { ...statements, facts: statements.facts.filter((fact) => fact.label.toLocaleLowerCase("el") !== count) };
}

/**
 * How the tile page groups its products, or null for one grid of cards: by piece for a family grouped so (radiators); by
 * the kind each type line names when the products hold a 3D element (round 17, wave 5: Faces & Figures' Body brick beside
 * its shaped tile, its relief elements and their composition), so that pieces of different kinds do not stand in one
 * alphabetical grid; a collection of tile pieces alone keeps its one grid.
 */
export function tileGrouping(view: Pick<CollectionView, "products">, family: Family): ProductGrouping | null {
  if (family.groups === "pieces") return "pieces";
  return holdsThreeDElement(view.products.items) ? "types" : null;
}

// ---------------------------------------------------------------- the page index

export type TileSectionId = "about" | "photos" | "range" | "products" | "configurations" | "codes" | "configurator" | "documents" | "similar";

/** The tile page's sections, in its one order, after the opener and before the enquiry band. */
export const TILE_SECTION_ORDER: readonly TileSectionId[] = ["about", "photos", "range", "products", "configurations", "codes", "configurator", "documents", "similar"];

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
export function tileSections(view: CollectionView, presence: TilePresence, words: TileWords): readonly TileSectionEntry[] {
  const { t, common } = words;
  const family = familyOf(view.category);
  const [range] = rangeTabs(view, family, words);
  const labels: Readonly<Record<TileSectionId, string | null>> = {
    about: presence.about ? common("theCollection") : null,
    photos: presence.photos ? common("photos") : null,
    range: range === undefined ? null : range.label,
    products: view.products.items.length > 0 && foldedProduct(view, family) === null ? (family.products === "compositions" ? t("compositions") : t("products")) : null,
    configurations: view.configurations === undefined ? null : t("configurations"),
    codes: view.codes === undefined ? null : t("codes"),
    configurator: presence.configurator ? common("configuration") : null,
    documents: view.downloads.length > 0 || view.technical !== undefined ? documentsLabel(view, t) : null,
    similar: presence.similar ? t("similar") : null,
  };
  return TILE_SECTION_ORDER.flatMap((id) => {
    const label = labels[id];
    return label === null ? [] : [{ id, label }];
  });
}
