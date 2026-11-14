import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { NOT_YET_TITLE, NotYetView } from "@/components/prototype/NotYetView";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta(NOT_YET_TITLE);
}

export default async function NotYetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NotYetView />;
}
