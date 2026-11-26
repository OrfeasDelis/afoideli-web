import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CollectionsPage } from "@/components/pages/CollectionsView";
import { siteTranslator } from "@/components/pages/messages";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";

type CollectionsProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CollectionsProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.common")("collections"), pageHref("collections", "el"), locale);
}

export default async function CollectionsIndexPage({ params }: CollectionsProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <CollectionsPage locale={locale} />;
}
