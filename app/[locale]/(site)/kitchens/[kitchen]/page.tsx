import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { categoryIds } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { isCompositionCategory } from "@/components/prototype/compositions";
import { compositionPlace } from "@/components/prototype/product-pages";
import { listProducts } from "@/lib/content";

// Kover Kitchen Outdoor, once the one kitchen page, built from the design system's demo dataset, was retired by the owner
// (round 17, A-22); content/site/redirects.json leads its old address to the kitchens category (wave 8, CN-25).

/** The compositions of the content records (compositions.ts): they once had pages here. */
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
