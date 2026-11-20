import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/prototype/catalogue-records";
import { CreditsView } from "@/components/prototype/CreditsView";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";

type CreditsProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CreditsProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.nav")("credits"), pageHref("credits", "el"), locale);
}

export default async function CreditsPage({ params }: CreditsProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  // Round 17 (D-07): a look that holds nothing has no page to link to.
  return <CreditsView shown={await subShown(locale)} />;
}
