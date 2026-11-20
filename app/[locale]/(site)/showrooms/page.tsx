import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { ShowroomsView } from "@/components/prototype/ShowroomViews";
import { getSite, listShowrooms } from "@/lib/content";

type ShowroomsProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: ShowroomsProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "site.common")("showrooms"), pageHref("showrooms", "el"), locale);
}

export default async function ShowroomsPage({ params }: ShowroomsProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const [site, showrooms] = await Promise.all([getSite(locale), listShowrooms(locale)]);
  return <ShowroomsView showrooms={showrooms.items} assist={site.assist} />;
}
