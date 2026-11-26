// The rules of the parts the tile and fittings layouts share (round 15), pure and tested
// (tests/floor-bath/collection-tile-model.test.ts): whether a hero opens the page across the window, where the row of
// photographs stands while it scrolls, and which other collections a page offers at its foot. Nothing branches on a slug
// or a brand.
import { minWidth, PAGE_MAX, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { CollectionView, ImageView } from "@/lib/content";

// ---------------------------------------------------------------- the opener's shape

/** A hero at least this much wider than tall (4:3) can run to the window's edges. */
export const OPENER_MIN_RATIO = 4 / 3;

/**
 * A hero at least this many pixels wide can run to the window's edges (round 15, review). The window-wide frame draws
 * the file at the window's width, whatever its own: a 1200px file is drawn at its own size or less on any window up to
 * 1200px, and at 1.3 times on a 1560px window, the page's widest column (--max), more on a wider one. 1200px is the
 * narrowest hero the two layouts drew across the window when this rule came, both taps records' (1200 × 600), which keep
 * their opener; Kore's (1600px) keeps its too. A narrower file stands in the page's column instead: in the tile layout's
 * split, beside the panel and at most 38.4rem by 48rem from 761px; in the fittings layout's head or row.
 */
export const OPENER_MIN_WIDTH = 1200;

/** How a layout opens on its hero: across the window, or in the page's column beside the words. */
export type OpenerShape = "wide" | "split";

/** Across the window only for a hero landscape enough for that frame and a file wide enough not to be stretched there. */
export function openerShape(image: Pick<ImageView, "width" | "height">): OpenerShape {
  return image.width >= OPENER_MIN_WIDTH && image.width >= image.height * OPENER_MIN_RATIO ? "wide" : "split";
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

// ---------------------------------------------------------------- the files

/**
 * A technical table of this many columns or more (a value per colour, Matheria's nine) takes the page's width under the
 * files, instead of the files column's two thirds, so that its columns show at once from 1051px (round 17, wave 5).
 */
export const WIDE_TECHNICAL = 6;

/** Whether the record's technical table is that wide. */
export function wideTechnical(view: Pick<CollectionView, "technical">): boolean {
  return (view.technical?.columns.length ?? 0) >= WIDE_TECHNICAL;
}

// ---------------------------------------------------------------- similar collections

/** How many other collections the page offers at most. */
export const SIMILAR_LIMIT = 4;

/**
 * A similar collection's card image, for next/image: four across from 1051px, two from 761px, and two across on a phone
 * too (collection-tile.css; round 17, wave 6), in the page's column (the margins 3vw, the gaps 1.4vw) and at most 351px
 * in the widest column. On a phone the margins are 18px and the gap 10px, so a card is (100vw - 36px - 10px) / 2 wide.
 */
export const SIMILAR_SIZES = sizes([[minWidth(PAGE_MAX), "351px"], [minWidth(WIDE_UP), "23vw"], [minWidth(PHONE_UP), "47vw"]], "calc(50vw - 23px)");

/**
 * One or two similar collections' card image: A-21's horizontal card from 761px, its photograph 160px wide beside its
 * words; on a phone half the column, as every similar card there (a card alone in its row keeps that width beside them).
 */
export const SIMILAR_FEW_SIZES = sizes([[minWidth(PHONE_UP), "160px"]], "calc(50vw - 23px)");

/** Up to `limit` other collections of the record's category, those of its own sub-category first, each in the given order. */
export function similarCollections(view: CollectionView, candidates: readonly CollectionView[], limit: number = SIMILAR_LIMIT): readonly CollectionView[] {
  if (view.category === null) return [];
  const others = candidates.filter((candidate) => candidate.category === view.category && candidate.slug !== view.slug);
  const same = view.sub === null ? [] : others.filter((candidate) => candidate.sub === view.sub);
  return [...same, ...others.filter((candidate) => !same.includes(candidate))].slice(0, limit);
}
