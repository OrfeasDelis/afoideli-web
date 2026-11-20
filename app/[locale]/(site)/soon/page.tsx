import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { NotYetView } from "@/components/prototype/NotYetView";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

type NotYetProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: NotYetProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.notYet")("title"), pageHref("soon", "el"), locale);
}

export default async function NotYetPage({ params }: NotYetProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <NotYetView />;
}
