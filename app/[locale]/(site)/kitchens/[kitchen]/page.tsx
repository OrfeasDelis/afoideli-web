import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { categoryIds } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { isCompositionCategory } from "@/components/pages/compositions";
import { compositionPlace } from "@/components/pages/product-pages";
import { listProducts } from "@/lib/content";

// This route only redirects: a kitchen composition has no page of its own, and its address here leads to its place on
// its collection page. The retired demo kitchen, Kover Kitchen Outdoor, is led to the kitchens category by
// content/site/redirects.json, before any route.

/** The compositions of the content records (components/pages/compositions.ts), whose addresses this route redirects. */
async function compositionSlugs(): Promise<readonly string[]> {
  const lists = await Promise.all(categoryIds().filter(isCompositionCategory).map(async (category) => (await listProducts("el", { category })).items));
  return lists.flat().filter((card) => card.collection !== null).map((card) => card.slug);
}

export async function generateStaticParams() {
  return (await compositionSlugs()).map((kitchen) => ({ kitchen }));
}

type KitchenProps = { params: Promise<{ locale: string; kitchen: string }> };

// Every address here redirects (to a composition's place on its collection page), and the page it leads to names itself,
// so this route names nothing.
export default async function KitchenPage({ params }: KitchenProps) {
  const { kitchen } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  // A composition has no page of its own: its old address leads, permanently, to its place on the collection page.
  const place = await compositionPlace(kitchen, locale);
  if (place === null) notFound();
  permanentRedirect(place);
}
