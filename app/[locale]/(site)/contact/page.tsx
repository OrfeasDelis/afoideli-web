import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContactView } from "@/components/pages/ContactView";
import { contactPreset, type PageQuery } from "@/components/pages/contact-preset";
import { siteTranslator } from "@/components/pages/messages";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";
import { getSite, listShowrooms } from "@/lib/content";

type ContactProps = { params: Promise<{ locale: string }>; searchParams: Promise<PageQuery> };

export async function generateMetadata({ params }: ContactProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return pageMeta(siteTranslator(locale, "ds")("contact"), pageHref("contact", "el"), locale);
}

export default async function ContactPage({ params, searchParams }: ContactProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const [site, showrooms, query] = await Promise.all([getSite(locale), listShowrooms(locale), searchParams]);
  // The request type, showroom and category the address presets (contactPath, lib/content/routes.ts: Home's tile of an
  // empty category leads here with its category), each one the site offers.
  const preset = contactPreset(query, showrooms.items.map((room) => room.id), locale);
  return <ContactView showrooms={showrooms.items} company={site.company} preset={preset} />;
}
