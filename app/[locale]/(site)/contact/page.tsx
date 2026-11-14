import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContactView } from "@/components/prototype/ContactView";
import { titleMeta } from "@/components/prototype/page-titles";
import { getSite, listShowrooms } from "@/lib/content";

export function generateMetadata(): Metadata {
  return titleMeta("Επικοινωνία");
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [site, showrooms] = await Promise.all([getSite("el"), listShowrooms("el")]);
  return <ContactView showrooms={showrooms.items} company={site.company} />;
}
