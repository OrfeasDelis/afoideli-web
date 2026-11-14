import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ItacaView } from "@/components/prototype/ItacaView";
import { itacaData } from "@/components/prototype/configurator/itaca-data";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta(itacaData().name);
}

export default async function ItacaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ItacaView />;
}
