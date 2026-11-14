import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { TilesView, tileSubs } from "@/components/prototype/CategoryViews";
import { tileSubTitle, titleMeta } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return tileSubs().map(({ id }) => ({ sub: id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ sub: string }> }): Promise<Metadata> {
  const { sub } = await params;
  return titleMeta(tileSubTitle(sub));
}

export default async function TileSubPage({ params }: { params: Promise<{ locale: string; sub: string }> }) {
  const { locale, sub } = await params;
  setRequestLocale(locale);
  if (!tileSubs().some((entry) => entry.id === sub)) notFound();
  return <TilesView sub={sub} />;
}
