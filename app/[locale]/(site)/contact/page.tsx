import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContactView } from "@/components/prototype/ContactView";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { getSite, listShowrooms } from "@/lib/content";

type ContactProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: ContactProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "ds")("contact"), pageHref("contact", "el"), locale);
}

export default async function ContactPage({ params }: ContactProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const [site, showrooms] = await Promise.all([getSite(locale), listShowrooms(locale)]);
  return <ContactView showrooms={showrooms.items} company={site.company} />;
}
