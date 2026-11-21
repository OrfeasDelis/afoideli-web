import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/prototype/catalogue-records";
import { TilesView, tileSubs } from "@/components/prototype/CategoryViews";
import { tileSubHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta, tileSubTitle } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return tileSubs("el").map(({ id }) => ({ sub: id }));
}

export const dynamicParams = false;

type TileSubProps = { params: Promise<{ locale: string; sub: string }> };

// Round 17 (D-07): a look that holds nothing has no page until its first record.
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
