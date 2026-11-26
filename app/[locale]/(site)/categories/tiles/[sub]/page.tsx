import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/pages/catalogue-records";
import { TilesView, tileSubs } from "@/components/pages/CategoryViews";
import { tileSubHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta, tileSubTitle } from "@/components/pages/page-titles";

export function generateStaticParams() {
  return tileSubs("el").map(({ id }) => ({ sub: id }));
}

type TileSubProps = { params: Promise<{ locale: string; sub: string }> };

// A look that holds nothing has no page until its first record: by the owner's decision an empty sub-category is
// hidden.
const isSub = async (sub: string): Promise<boolean> => tileSubs("el").some((entry) => entry.id === sub) && (await subShown("el"))("tiles", sub);

export async function generateMetadata({ params }: TileSubProps): Promise<Metadata> {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  return (await isSub(sub)) ? pageMeta(tileSubTitle(sub, locale), tileSubHref(sub, "el"), locale) : {};
}

export default async function TileSubPage({ params }: TileSubProps) {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (!(await isSub(sub))) notFound();
  return <TilesView sub={sub} locale={locale} />;
}
