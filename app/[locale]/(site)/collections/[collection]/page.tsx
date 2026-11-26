import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionPage as Template } from "@/components/templates/collection";
import { collectionPageSlugs, loadCollectionPage, loadSimilarCollections } from "@/components/pages/collection-pages";
import { collectionPageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";

// Every collection page is the one template (components/templates/collection), for each collection record the content
// layer serves, so adding a record adds a page with no code; any other slug is Not found (an old address is redirected
// by content/site/redirects.json before any route). The page also receives the other collections of its category, which
// the tile, fittings and kitchen layouts offer at their foot. Every page is served in Greek and in English.
export async function generateStaticParams() {
  return (await collectionPageSlugs()).map((collection) => ({ collection }));
}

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
  const page = await loadCollectionPage(collection, locale);
  if (page === null) notFound();
  const similar = await loadSimilarCollections(page.view, locale);
  return <Template collection={page.view} configurator={page.slots.configurator} openIssues={page.openIssues} similar={similar} />;
}
