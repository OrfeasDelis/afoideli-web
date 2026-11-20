import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FurnitureView, KitchensView, RecordsCategoryView, SanitaryView, TapsView, TilesView } from "@/components/prototype/CategoryViews";
import { CATEGORY_IDS } from "@/components/prototype/nav";
import { categoryTitle, titleMeta } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return CATEGORY_IDS.map((category) => ({ category }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  return titleMeta(categoryTitle(category));
}

export default async function CategoryPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  if (category === "tiles") return <TilesView />;
  if (category === "sanitary") return <SanitaryView />;
  if (category === "taps") return <TapsView />;
  if (category === "furniture") return <FurnitureView />;
  if (category === "kitchens") return <KitchensView />;
  if ((CATEGORY_IDS as readonly string[]).includes(category)) return <RecordsCategoryView id={category} />;
  notFound();
}
