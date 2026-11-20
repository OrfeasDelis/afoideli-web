import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CollectionsPage } from "@/components/prototype/CollectionsView";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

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
