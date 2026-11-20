import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FurnitureView, KitchensView, RecordsCategoryView, SanitaryView, TapsView, TilesView } from "@/components/prototype/CategoryViews";
import { CATEGORY_IDS, categoryHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { categoryTitle, pageMeta } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return CATEGORY_IDS.map((category) => ({ category }));
}

export const dynamicParams = false;

type CategoryProps = { params: Promise<{ locale: string; category: string }> };

export async function generateMetadata({ params }: CategoryProps): Promise<Metadata> {
  const { category } = await params;
  const locale = pageLocale((await params).locale);
  const title = categoryTitle(category, locale);
  return title === undefined ? {} : pageMeta(title, categoryHref(category, "el"), locale);
}

export default async function CategoryPage({ params }: CategoryProps) {
  const { category } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (category === "tiles") return <TilesView locale={locale} />;
  if (category === "sanitary") return <SanitaryView locale={locale} />;
  if (category === "taps") return <TapsView locale={locale} />;
  if (category === "furniture") return <FurnitureView locale={locale} />;
  if (category === "kitchens") return <KitchensView locale={locale} />;
  if ((CATEGORY_IDS as readonly string[]).includes(category)) return <RecordsCategoryView id={category} locale={locale} />;
  notFound();
}
