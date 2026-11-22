// What a listing must hold, read from the records (wave 8, RD-05): tests that named every collection of a category or a
// brand by hand needed an edit for each import. The pages are the content layer's, in its recommended order, at the
// address the site gives a collection's page; a count is written in the words the pages use (site.units).
import { collectionPageHref } from "@/components/prototype/nav";
import { getCollection, listCollections } from "@/lib/content";
import type { Locale } from "@/lib/content";
import el from "@/messages/el.json";
import en from "@/messages/en.json";

export interface RecordFilter {
  readonly category?: string;
  readonly brand?: string;
  /** A sub-category of the category: a tile look, a kind of sanitary ware. */
  readonly sub?: string;
}

/** The pages of the collection records the filter selects, in the content layer's order. */
export async function recordPages(filter: RecordFilter, locale: Locale): Promise<readonly string[]> {
  const query = { ...(filter.category === undefined ? {} : { category: filter.category }), ...(filter.brand === undefined ? {} : { brand: filter.brand }) };
  const cards = (await listCollections(locale, query)).items;
  const subs = filter.sub === undefined ? null : await Promise.all(cards.map(async (card) => (await getCollection(locale, card.slug))?.sub ?? null));
  return cards.filter((_card, index) => subs === null || subs[index] === filter.sub).map((card) => collectionPageHref(card.slug, locale));
}

/** «8 συλλογές», "1 collection": a count of collections as the pages write it. */
export function collectionsCount(count: number, locale: Locale): string {
  const units = (locale === "el" ? el : en).site.units.collections;
  return `${count} ${count === 1 ? units.one : units.other}`;
}
