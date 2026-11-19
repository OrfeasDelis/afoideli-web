// A collection record's card in a listing (moved from RecordCollectionView, round 13 task B): the record's summary and
// card photograph, with how many products it holds and how many options, both counted from the record. What the options
// are called follows the record's category, as on its page: colours, finishes, or a kitchen's door types. Round 15: the
// tile page's similar collections take the same card with what each record counts of itself (countedFacts).
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { doorTypes, familyOf, optionsWord, productUnits } from "@/components/floor-bath/collection/model";
import type { CollectionView } from "@/lib/content";
import { collectionPageHref } from "./nav";
import { countLabel } from "./trails";

const OPTION_UNITS = {
  colours: { one: "χρώμα", other: "χρώματα" },
  finishes: { one: "φινίρισμα", other: "φινιρίσματα" },
  "door-types": { one: "τύπος πόρτας", other: "τύποι πόρτας" },
} as const;

const COUNTED_UNITS = {
  sizes: { one: "μέγεθος", other: "μεγέθη" },
  surfaces: { one: "επιφάνεια", other: "επιφάνειες" },
  thicknesses: { one: "πάχος", other: "πάχη" },
} as const;

/** The options as a card counts them, «6 χρώματα», or in the source's own word when the record gives one, «8 υφές»; null for none. */
export function optionCount(record: CollectionView): string | null {
  const family = familyOf(record.category);
  const options = family.options === "door-types" ? doorTypes(record).length : record.colours.length;
  if (options === 0) return null;
  const own = optionsWord(record, family);
  return own === optionsWord({ colours: [] }, family) ? countLabel(options, OPTION_UNITS[family.options]) : `${options} ${own.toLocaleLowerCase("el")}`;
}

/** A count and its noun, or nothing for none. */
const counted = (value: number, unit: { readonly one: string; readonly other: string }): readonly string[] => (value > 0 ? [countLabel(value, unit)] : []);

/**
 * What a record counts of itself, as the similar collections' cards state it: its options, its sizes (each size its rows
 * print once, across the surfaces), its surfaces and its thicknesses; a kind it has none of is left out.
 */
export function countedFacts(record: CollectionView): readonly string[] {
  const options = optionCount(record);
  const sizes = new Set(Object.values(record.formats).flatMap((rows) => rows.map((row) => row.format))).size;
  return [
    ...(options === null ? [] : [options]),
    ...counted(sizes, COUNTED_UNITS.sizes),
    ...counted(record.surfaces.length, COUNTED_UNITS.surfaces),
    ...counted(new Set(record.thickness).size, COUNTED_UNITS.thicknesses),
  ];
}

/**
 * A collection record's card with what it counts of itself, at its page's address (the similar collections at a
 * collection page's foot), its image fetched for the grid's slot when `sizes` names one.
 */
export function countedCollectionCard(record: CollectionView, eager = false, sizes?: string): ReactElement {
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href: collectionPageHref(record.slug),
    summary: record.summary,
    facts: countedFacts(record),
    colours: [],
    image: record.media.card,
    eager,
    ...(sizes === undefined ? {} : { sizes }),
  });
}

export function recordCollectionCard(record: CollectionView, href: string, eager = true): ReactElement {
  const family = familyOf(record.category);
  const options = optionCount(record);
  const facts = [...(record.products.total > 0 ? [countLabel(record.products.total, productUnits(family))] : []), ...(options === null ? [] : [options])];
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href,
    summary: record.summary,
    facts,
    colours: [],
    image: record.media.card,
    eager,
  });
}
