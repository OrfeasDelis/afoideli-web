import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/prototype/CollectionView";
import { COLLECTION_IDS } from "@/components/prototype/nav";
import { ThinCollectionView } from "@/components/prototype/ThinCollectionView";

export function generateStaticParams() {
  return COLLECTION_IDS.map((collection) => ({ collection }));
}

export const dynamicParams = false;

export default async function CollectionPage({ params }: { params: Promise<{ locale: string; collection: string }> }) {
  const { locale, collection } = await params;
  setRequestLocale(locale);
  if (collection === "pierre-vive") return <CollectionView />;
  if ((COLLECTION_IDS as readonly string[]).includes(collection)) return <ThinCollectionView id={collection} />;
  notFound();
}
