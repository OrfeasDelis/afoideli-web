// The collection cards of the prototype in one place: the card of a collection as the listings draw it, by the collection's
// reference (spaces.ts). SpaceView and the Collections index both read it, so a card is made by one adapter and never copied.
// Round 17: in the page's language.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { CollectionCard, type CollectionCardProps } from "@/components/ds/CollectionCard";
import { getCollection, listCollections } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { cardWords, kitchenCard } from "./CategoryViews";
import { collectionHref, collectionPageHref, NAV_CATEGORY_IDS } from "./nav";
import { recordCollectionCard } from "./record-collection-card";
import { itacaCollectionCard } from "./SanitaryListing";
import type { RecordCollectionRef, SpaceCollectionRef } from "./spaces";
import { octoCollectionCard } from "./TapsListing";

/**
 * The collection records the spaces and the Collections index hold: every served record whose category is one of the
 * prototype's categories, read from the record (round 13, task B), so that a new record joins them with no code. In the
 * category list's order, then the content layer's recommended order.
 */
export async function loadRecordCollectionRefs(): Promise<readonly RecordCollectionRef[]> {
  // Which records a category holds is the same in either language: the Greek list is read.
  const lists = await Promise.all(NAV_CATEGORY_IDS.map(async (category) => ({ category, list: await listCollections("el", { category }) })));
  return lists.flatMap(({ category, list }) => list.items.map((card) => ({ id: card.slug, category, outdoor: card.applications.includes("outdoor") })));
}

/** A collection's card in the page's language, with the brand it shows (the Collections index filters by it); null when the data lacks the collection. */
export async function cardOf(ref: SpaceCollectionRef, index: number, locale: Locale): Promise<ReactElement<CollectionCardProps> | null> {
  const eager = index < 3;
  if (ref.kind === "kitchen") return kitchenCard(locale, eager) as ReactElement<CollectionCardProps>;
  if (ref.kind === "tile") {
    const collection = demo.collections.find((entry) => entry.id === ref.id);
    return collection === undefined ? null : createElement(CollectionCard, collectionCardProps([collection, { lang: locale, href: collectionHref(collection.id, locale), eager }]));
  }
  const record = await getCollection(locale, ref.id);
  if (record === null) return null;
  // Two listing cards count what their category pages list (the catalogue's items), not the record's products.
  if (ref.id === "zucchetti-octo-x") return octoCollectionCard(record, locale, eager) as ReactElement<CollectionCardProps>;
  if (ref.id === "ceramica-cielo-itaca") return itacaCollectionCard(record, locale, eager) as ReactElement<CollectionCardProps>;
  return recordCollectionCard(record, collectionPageHref(record.slug, locale), cardWords(locale), eager) as ReactElement<CollectionCardProps>;
}
