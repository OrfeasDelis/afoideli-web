import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductSheet } from "@/components/templates/product";
import { collectionPageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";
import { compositionPlace, loadProductPage, OCTO_X_SLUG, productPageSlugs } from "@/components/pages/product-pages";
import { getCollection } from "@/lib/content";
import { pathFor } from "@/lib/content/routes";

// Every product page is the one sheet (components/templates/product): each product record the content layer lists and
// each demo product of the review stage, so adding a record adds a page with no code. A kitchen composition has no page
// of its own: its address leads to its place on its collection's page (components/pages/compositions.ts), as Octo X's
// address leads to its configurator, which stands on its collection page by the owner's decision. Any other slug is Not
// found. Every page is served in Greek and in English.
export async function generateStaticParams() {
  return (await productPageSlugs()).map((product) => ({ product }));
}

type ProductProps = { params: Promise<{ locale: string; product: string }> };

export async function generateMetadata({ params }: ProductProps): Promise<Metadata> {
  const { product } = await params;
  const locale = pageLocale((await params).locale);
  const page = await loadProductPage(product, locale);
  return page === null ? {} : pageMeta(page.view.name, pathFor("product", page.view.slug, "el"), locale, page.view.seo.description);
}

export default async function ProductPage({ params }: ProductProps) {
  const { product } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const place = await compositionPlace(product, locale);
  if (place !== null) permanentRedirect(place);
  // Octo X's configurator stands on its collection page: the product address leads to that section, and only while the
  // collection is served, so a held-back Octo X answers Not found here as its collection page does.
  if (product === OCTO_X_SLUG) {
    if ((await getCollection(locale, OCTO_X_SLUG)) === null) notFound();
    permanentRedirect(`${collectionPageHref(OCTO_X_SLUG, locale)}#configurator`);
  }
  const page = await loadProductPage(product, locale);
  if (page === null) notFound();
  return <ProductSheet product={page.view} />;
}
