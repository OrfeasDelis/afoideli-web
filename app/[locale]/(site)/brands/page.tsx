import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { BrandsIndexView } from "@/components/prototype/BrandViews";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

type BrandsProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: BrandsProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.common")("brands"), pageHref("brands", "el"), locale);
}

export default async function BrandsPage({ params }: BrandsProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <BrandsIndexView locale={locale} />;
}
