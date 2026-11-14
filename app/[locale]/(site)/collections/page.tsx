import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CollectionsPage } from "@/components/prototype/CollectionsView";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta("Συλλογές");
}

export default async function CollectionsIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CollectionsPage />;
}
