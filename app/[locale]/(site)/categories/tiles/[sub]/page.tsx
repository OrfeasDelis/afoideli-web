import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { TilesView, tileSubs } from "@/components/prototype/CategoryViews";

export function generateStaticParams() {
  return tileSubs().map(({ id }) => ({ sub: id }));
}

export const dynamicParams = false;

export default async function TileSubPage({ params }: { params: Promise<{ locale: string; sub: string }> }) {
  const { locale, sub } = await params;
  setRequestLocale(locale);
  if (!tileSubs().some((entry) => entry.id === sub)) notFound();
  return <TilesView sub={sub} />;
}
