import { setRequestLocale } from "next-intl/server";
import { ContactView } from "@/components/prototype/ContactView";
import { listShowrooms } from "@/lib/content";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const showrooms = await listShowrooms("el");
  return <ContactView showrooms={showrooms.items} />;
}
