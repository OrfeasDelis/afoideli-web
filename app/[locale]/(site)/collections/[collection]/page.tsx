import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/prototype/CollectionView";

// Only Pierre Vive has a collection page in the prototype.
export function generateStaticParams() {
  return [{ collection: "pierre-vive" }];
}

export const dynamicParams = false;

export default async function CollectionPage({ params }: { params: Promise<{ locale: string; collection: string }> }) {
  const { locale, collection } = await params;
  setRequestLocale(locale);
  if (collection !== "pierre-vive") notFound();
  return <CollectionView />;
}
