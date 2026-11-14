import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { OctoXView } from "@/components/prototype/OctoXView";
import { octoXData } from "@/components/prototype/configurator/octo-x-data";
import { titleMeta } from "@/components/prototype/page-titles";

export function generateMetadata(): Metadata {
  return titleMeta(octoXData().name);
}

export default async function OctoXPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OctoXView />;
}
