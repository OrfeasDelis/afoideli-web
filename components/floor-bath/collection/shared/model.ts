// The rules of the parts the tile and fittings layouts share (round 15), pure and tested
// (tests/floor-bath/collection-tile-model.test.ts): where the row of photographs stands while it scrolls, and which other
// collections a page offers at its foot. Nothing branches on a slug or a brand.
import type { CollectionView } from "@/lib/content";

export const SIMILAR_TITLE = "Παρόμοιες συλλογές";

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

// ---------------------------------------------------------------- similar collections

/** How many other collections the page offers at most. */
export const SIMILAR_LIMIT = 4;

/**
 * A similar collection's card image, for next/image: four across from 1051px, two from 761px, one below
 * (collection-tile.css), in the page's column (the margins 3vw, the gaps 1.4vw) and at most 351px in the widest column.
 */
export const SIMILAR_SIZES = "(min-width: 1560px) 351px, (min-width: 1051px) 23vw, (min-width: 761px) 47vw, calc(100vw - 36px)";

/** Up to `limit` other collections of the record's category, those of its own sub-category first, each in the given order. */
export function similarCollections(view: CollectionView, candidates: readonly CollectionView[], limit: number = SIMILAR_LIMIT): readonly CollectionView[] {
  if (view.category === null) return [];
  const others = candidates.filter((candidate) => candidate.category === view.category && candidate.slug !== view.slug);
  const same = view.sub === null ? [] : others.filter((candidate) => candidate.sub === view.sub);
  return [...same, ...others.filter((candidate) => !same.includes(candidate))].slice(0, limit);
}
