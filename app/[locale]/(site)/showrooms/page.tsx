import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { siteTranslator } from "@/components/pages/messages";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";
import { ShowroomsView } from "@/components/pages/ShowroomViews";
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
