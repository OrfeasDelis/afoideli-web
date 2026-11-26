import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CreditsView } from "@/components/pages/CreditsView";
import { siteTranslator } from "@/components/pages/messages";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";

type CreditsProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CreditsProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.nav")("credits"), pageHref("credits", "el"), locale);
}

export default async function CreditsPage({ params }: CreditsProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <CreditsView />;
}
