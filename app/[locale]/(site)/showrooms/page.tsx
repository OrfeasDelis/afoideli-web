import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { titleMeta } from "@/components/prototype/page-titles";
import { ShowroomsView } from "@/components/prototype/ShowroomViews";
import { getSite, listShowrooms } from "@/lib/content";

export function generateMetadata(): Metadata {
  return titleMeta("Showrooms");
}

export default async function ShowroomsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [site, showrooms] = await Promise.all([getSite("el"), listShowrooms("el")]);
  return <ShowroomsView showrooms={showrooms.items} assist={site.assist} />;
}
