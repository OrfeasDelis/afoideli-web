import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CreditsView } from "@/components/prototype/CreditsView";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta("Πηγές φωτογραφιών");
}

export default async function CreditsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CreditsView />;
}
