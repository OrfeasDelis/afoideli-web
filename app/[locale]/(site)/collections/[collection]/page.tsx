import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionPage as Template } from "@/components/floor-bath/collection";
import { collectionElsewhere, collectionPageSlugs, loadCollectionPage, loadSimilarCollections } from "@/components/prototype/collection-pages";
import { titleMeta } from "@/components/prototype/page-titles";

// Every collection page is the one template: each served collection record and each demo collection, so adding a record
// adds a page with no code (round 13, task B). A record whose page stands elsewhere redirects there; any other slug is Not found.
// Round 15: the page also receives the other collections of its category, which the tile layout offers at its foot.
export async function generateStaticParams() {
  return (await collectionPageSlugs()).map((collection) => ({ collection }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ collection: string }> }): Promise<Metadata> {
  const { collection } = await params;
  return titleMeta((await loadCollectionPage(collection))?.view.name);
}

export default async function CollectionPage({ params }: { params: Promise<{ locale: string; collection: string }> }) {
  const { locale, collection } = await params;
  setRequestLocale(locale);
  const elsewhere = collectionElsewhere(collection);
  if (elsewhere !== undefined) permanentRedirect(elsewhere);
  const page = await loadCollectionPage(collection);
  if (page === null) notFound();
  const similar = await loadSimilarCollections(page.view);
  return <Template collection={page.view} configurator={page.slots.configurator} openIssues={page.openIssues} similar={similar} />;
}
