import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductSheet } from "@/components/floor-bath/product";
import { compositionHref } from "@/components/prototype/nav";
import { titleMeta } from "@/components/prototype/page-titles";
import { isComposition, loadProductPage, productPageSlugs } from "@/components/prototype/product-pages";

// Every product page is the one sheet (round 14, task E): each product record the content layer lists, each demo product
// and Octo X (its configurator in the sheet's slot), so adding a record adds a page with no code. A kitchen composition has
// no page of its own: its address leads to its place on the collection page. Any other slug is Not found.
export async function generateStaticParams() {
  return (await productPageSlugs()).map((product) => ({ product }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ product: string }> }): Promise<Metadata> {
  const { product } = await params;
  return titleMeta((await loadProductPage(product))?.view.name);
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; product: string }> }) {
  const { locale, product } = await params;
  setRequestLocale(locale);
  if (await isComposition(product)) permanentRedirect(compositionHref(product));
  const page = await loadProductPage(product);
  if (page === null) notFound();
  return <ProductSheet product={page.view} configurator={page.slots.configurator} />;
}
