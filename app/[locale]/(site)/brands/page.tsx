import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { BrandsIndexView } from "@/components/prototype/BrandViews";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta("Brands");
}

export default async function BrandsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BrandsIndexView />;
}
