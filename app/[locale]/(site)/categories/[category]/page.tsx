import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { categoryHref, categoryIds, isCategory } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { categoryTitle, pageMeta } from "@/components/prototype/page-titles";

// Every category of the taxonomy (content/taxonomy/categories.json) has its page, so a category the taxonomy adds has one
// with no code (round 17, R-11); any other address is Not found.
export function generateStaticParams() {
  return categoryIds().map((category) => ({ category }));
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
  if (!isCategory(category)) notFound();
  return <CategoryView id={category} locale={locale} />;
}
