import { setRequestLocale } from "next-intl/server";
import { ContactView } from "@/components/prototype/ContactView";
import { getSite, listShowrooms } from "@/lib/content";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [site, showrooms] = await Promise.all([getSite("el"), listShowrooms("el")]);
  return <ContactView showrooms={showrooms.items} company={site.company} />;
}
