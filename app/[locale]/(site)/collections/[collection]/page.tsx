import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionPage as Template } from "@/components/floor-bath/collection";
import { collectionElsewhere, collectionPageSlugs, loadCollectionPage, loadSimilarCollections } from "@/components/prototype/collection-pages";
import { collectionPageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

// Every collection page is the one template: each served collection record and each demo collection, so adding a record
// adds a page with no code (round 13, task B). A record whose page stands elsewhere redirects there, in the page's
// language; any other slug is Not found. Round 15: the page also receives the other collections of its category, which
// the tile layout offers at its foot. Round 17: every page in Greek and in English.
export async function generateStaticParams() {
  return (await collectionPageSlugs()).map((collection) => ({ collection }));
}

export const dynamicParams = false;

type CollectionProps = { params: Promise<{ locale: string; collection: string }> };

export async function generateMetadata({ params }: CollectionProps): Promise<Metadata> {
  const { collection } = await params;
  const locale = pageLocale((await params).locale);
  const page = await loadCollectionPage(collection, locale);
  return page === null ? {} : pageMeta(page.view.name, collectionPageHref(collection, "el"), locale, page.view.seo.description);
}

export default async function CollectionPage({ params }: CollectionProps) {
  const { collection } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const elsewhere = collectionElsewhere(collection, locale);
  if (elsewhere !== undefined) permanentRedirect(elsewhere);
  const page = await loadCollectionPage(collection, locale);
  if (page === null) notFound();
  const similar = await loadSimilarCollections(page.view, locale);
  return <Template collection={page.view} configurator={page.slots.configurator} openIssues={page.openIssues} similar={similar} />;
}
