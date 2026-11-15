import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductSheet } from "@/components/floor-bath/product";
import { compositionHref } from "@/components/prototype/nav";
import { draftTitle, titleMeta } from "@/components/prototype/page-titles";
import { getProduct, listProducts, listSlugs } from "@/lib/content";

// The draft of an alternative product page layout (round 13, task C), beside each product's current page while the owner
// chooses: every product the content layer lists, through the one sheet. A kitchen composition has no page of its own,
// so its draft address leads to its place on the collection page, as its product address does, with a temporary redirect,
// since the draft address goes when the owner has chosen; any other slug is Not found.
const LANG = "el";

export async function generateStaticParams() {
  return (await listSlugs("product")).map((product) => ({ product }));
}

export async function generateMetadata({ params }: { params: Promise<{ product: string }> }): Promise<Metadata> {
  const { product } = await params;
  return titleMeta(draftTitle((await getProduct(LANG, product))?.name));
}

export default async function DraftProductPage({ params }: { params: Promise<{ locale: string; product: string }> }) {
  const { locale, product } = await params;
  setRequestLocale(locale);
  if ((await listProducts(LANG, { category: "kitchens" })).items.some((card) => card.slug === product)) redirect(compositionHref(product));
  const record = await getProduct(LANG, product);
  if (record === null) notFound();
  return <ProductSheet product={record} />;
}
