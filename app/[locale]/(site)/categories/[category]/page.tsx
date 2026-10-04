import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SanitaryView, TapsView, TilesView } from "@/components/prototype/CategoryViews";

const CATEGORIES = ["tiles", "sanitary", "taps"] as const;

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

export const dynamicParams = false;

export default async function CategoryPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  if (category === "tiles") return <TilesView />;
  if (category === "sanitary") return <SanitaryView />;
  if (category === "taps") return <TapsView />;
  notFound();
}
