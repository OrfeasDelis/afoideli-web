import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/prototype/CollectionView";
import { COLLECTION_IDS, isCompositionCollection, RECORD_COLLECTION_IDS } from "@/components/prototype/nav";
import { PoeticaView } from "@/components/prototype/PoeticaView";
import { RecordCollectionView } from "@/components/prototype/RecordCollectionView";
import { ThinCollectionView } from "@/components/prototype/ThinCollectionView";
import { collectionTitle, titleMeta } from "@/components/prototype/page-titles";
import { getCollection } from "@/lib/content";

export function generateStaticParams() {
  return [...COLLECTION_IDS, ...RECORD_COLLECTION_IDS].map((collection) => ({ collection }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ collection: string }> }): Promise<Metadata> {
  const { collection } = await params;
  if ((RECORD_COLLECTION_IDS as readonly string[]).includes(collection)) return titleMeta((await getCollection("el", collection))?.name);
  return titleMeta(collectionTitle(collection));
}

export default async function CollectionPage({ params }: { params: Promise<{ locale: string; collection: string }> }) {
  const { locale, collection } = await params;
  setRequestLocale(locale);
  if (collection === "pierre-vive") return <CollectionView />;
  if ((COLLECTION_IDS as readonly string[]).includes(collection)) return <ThinCollectionView id={collection} />;
  if (isCompositionCollection(collection)) return <PoeticaView slug={collection} />;
  if ((RECORD_COLLECTION_IDS as readonly string[]).includes(collection)) return <RecordCollectionView slug={collection} />;
  notFound();
}
