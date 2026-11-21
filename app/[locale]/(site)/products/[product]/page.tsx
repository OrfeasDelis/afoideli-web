import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductSheet } from "@/components/floor-bath/product";
import { collectionPageHref, compositionHref } from "@/components/prototype/nav";
import { OCTO_X_SLUG } from "@/components/prototype/octo-x-view";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { isComposition, loadProductPage, productPageSlugs } from "@/components/prototype/product-pages";
import { pathFor } from "@/lib/content/routes";

// Every product page is the one sheet (round 14, task E): each product record the content layer lists, each demo product
// and Octo X (its configurator in the sheet's slot), so adding a record adds a page with no code. A kitchen composition has
// no page of its own: its address leads to its place on the collection page. Any other slug is Not found. Round 17: every
// page in Greek and in English.
export async function generateStaticParams() {
  return (await productPageSlugs()).map((product) => ({ product }));
}

export const dynamicParams = false;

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
  if (await isComposition(product)) permanentRedirect(compositionHref(product, locale));
  const page = await loadProductPage(product, locale);
  if (page === null) notFound();
  // Octo X's configurator stands on its collection page (D-09): the product address leads to that section, and only
  // while the collection is served, so a held-back Octo X answers Not found here as its collection page does.
  if (product === OCTO_X_SLUG) permanentRedirect(`${collectionPageHref(OCTO_X_SLUG, locale)}#configurator`);
  return <ProductSheet product={page.view} configurator={page.slots.configurator} />;
}
