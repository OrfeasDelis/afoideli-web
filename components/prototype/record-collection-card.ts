// A collection record's card in a listing (moved from RecordCollectionView, round 13 task B): the record's summary and
// card photograph, with how many products it holds and how many options, both counted from the record. What the options
// are called follows the record's category, as on its page: colours, finishes, or a kitchen's door types. Round 15: the
// tile page's similar collections take the same card with what each record counts of itself (countedFacts). Round 17: the
// counts' words are messages, given in the page's language (CardWords); since wave 9 a brand's page states the listings'
// counts on its collection cards too (listingFacts).
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ui/CollectionCard";
import { SIZES_CARD_LISTING } from "@/components/ui/Media";
import { doorTypes, familyOf, familyWord, optionsWord, productUnits } from "@/components/floor-bath/collection/model";
import { unitOf, type Translate } from "@/components/site/i18n";
import type { CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { countLabel } from "@/components/site/count-label";
import { collectionPageHref } from "./nav";

/** A card's words in the page's language: the site.collection and the site.units messages. */
export interface CardWords {
  readonly collection: Translate;
  readonly units: Translate;
}

/** Each family's unit for its options, by its key in site.units. */
const OPTION_UNITS = { colours: "colours", finishes: "finishes", "door-types": "doorTypes" } as const;

/** The options as a card counts them, «6 χρώματα», or in the source's own word when the record gives one, «8 υφές»; null for none. */
export function optionCount(record: CollectionView, words: CardWords): string | null {
  const family = familyOf(record.category);
  const options = family.options === "door-types" ? doorTypes(record).length : record.colours.length;
  if (options === 0) return null;
  const own = optionsWord(record, family, words.collection);
  return own === familyWord(family, words.collection) ? countLabel(options, unitOf(words.units, OPTION_UNITS[family.options])) : `${options} ${own.toLocaleLowerCase("el")}`;
}

/** A count and its noun, or nothing for none. */
const counted = (value: number, unit: { readonly one: string; readonly other: string }): readonly string[] => (value > 0 ? [countLabel(value, unit)] : []);

/**
 * What a record counts of itself, as the similar collections' cards state it: its options, its sizes (each size its rows
 * print once, across the surfaces), its surfaces and its thicknesses; a kind it has none of is left out.
 */
export function countedFacts(record: CollectionView, words: CardWords): readonly string[] {
  const options = optionCount(record, words);
  const sizes = new Set(Object.values(record.formats).flatMap((rows) => rows.map((row) => row.format))).size;
  return [
    ...(options === null ? [] : [options]),
    ...counted(sizes, unitOf(words.units, "sizes")),
    ...counted(record.surfaces.length, unitOf(words.units, "surfaces")),
    ...counted(new Set(record.thickness).size, unitOf(words.units, "thicknesses")),
  ];
}

/**
 * A collection record's card with what it counts of itself, at its page's address in the page's language (the similar
 * collections at a collection page's foot), its image fetched for the grid's slot when `sizes` names one.
 */
export function countedCollectionCard(record: CollectionView, locale: Locale, words: CardWords, eager = false, sizes?: string): ReactElement {
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href: collectionPageHref(record.slug, locale),
    summary: record.summary,
    facts: countedFacts(record, words),
    colours: [],
    image: record.media.card,
    eager,
    ...(sizes === undefined ? {} : { sizes }),
  });
}

/**
 * A collection's short counts, as a listing's card states them (the Collections index, the category pages) and a brand's
 * page states them too (round 17, wave 9; the owner's «The same short counts as on the Collections page»): how many products
 * it holds, then how many options, each left out where it has none.
 */
export function listingFacts(record: CollectionView, words: CardWords): readonly string[] {
  const options = optionCount(record, words);
  const products = record.products.total > 0 ? [countLabel(record.products.total, productUnits(familyOf(record.category), words.collection, words.units))] : [];
  return [...products, ...(options === null ? [] : [options])];
}

/** A collection record's card in a listing, at `href`, with how many products it holds and how many options. */
export function recordCollectionCard(record: CollectionView, href: string, words: CardWords, eager = true): ReactElement {
  const facts = listingFacts(record, words);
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
    // Two across on a phone (BR-22): the picture is fetched for half the column there.
    sizes: SIZES_CARD_LISTING,
  });
}
