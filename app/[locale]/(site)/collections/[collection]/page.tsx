import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionPage as Template } from "@/components/floor-bath/collection";
import { collectionPageSlugs, loadCollectionPage, loadSimilarCollections } from "@/components/prototype/collection-pages";
import { collectionPageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

// Every collection page is the one template: each served collection record and each demo collection, so adding a record
// adds a page with no code (round 13, task B); any other slug is Not found (an old address is redirected by
// content/site/redirects.json before any route, round 17, wave 8, CN-25). Round 15: the page also receives the other
// collections of its category, which the tile layout offers at its foot. Round 17: every page in Greek and in English.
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
