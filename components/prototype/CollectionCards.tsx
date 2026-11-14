// The collection cards of the prototype in one place: the card of a collection as the listings draw it, by the collection's
// reference (spaces.ts). SpaceView and the Collections index both read it, so a card is made by one adapter and never copied.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { CollectionCard, type CollectionCardProps } from "@/components/ds/CollectionCard";
import { getCollection } from "@/lib/content";
import { kitchenCard } from "./CategoryViews";
import { collectionHref, HREF } from "./nav";
import { itacaCollectionCard } from "./SanitaryListing";
import type { SpaceCollectionRef } from "./spaces";
import { recordCollectionCard } from "./RecordCollectionView";
import { nostromoCollectionCard, octoCollectionCard } from "./TapsListing";

/** A collection's card, with the brand it shows (the Collections index filters by it); null when the data lacks the collection. */
export async function cardOf(ref: SpaceCollectionRef, index: number): Promise<ReactElement<CollectionCardProps> | null> {
  const eager = index < 3;
  if (ref.kind === "kitchen") return kitchenCard(eager) as ReactElement<CollectionCardProps>;
  if (ref.kind === "tile") {
    const collection = demo.collections.find((entry) => entry.id === ref.id);
    return collection === undefined ? null : createElement(CollectionCard, collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager }]));
  }
  const record = await getCollection("el", ref.id);
  if (record === null) return null;
  if (ref.id === "zucchetti-octo-x") return octoCollectionCard(record, eager) as ReactElement<CollectionCardProps>;
  if (ref.id === "fantini-nostromo") return nostromoCollectionCard(record, eager) as ReactElement<CollectionCardProps>;
  if (ref.id === "scavolini-poetica") return recordCollectionCard(record, HREF.poetica, eager) as ReactElement<CollectionCardProps>;
  return itacaCollectionCard(record, eager) as ReactElement<CollectionCardProps>;
}
