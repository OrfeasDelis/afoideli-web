import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { siteTranslator } from "@/components/prototype/messages";
import { SPACE_IDS, spaceHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { SpaceView } from "@/components/prototype/SpaceView";
import { spaceById, spaceLabel } from "@/components/prototype/spaces";

export function generateStaticParams() {
  return SPACE_IDS.map((space) => ({ space }));
}

export const dynamicParams = false;

type SpaceProps = { params: Promise<{ locale: string; space: string }> };

export async function generateMetadata({ params }: SpaceProps): Promise<Metadata> {
  const { space } = await params;
  const locale = pageLocale((await params).locale);
  const found = spaceById(space);
  return found === undefined ? {} : pageMeta(spaceLabel(found, siteTranslator(locale, "site.spaces")), spaceHref(found.id, "el"), locale);
}

export default async function SpacePage({ params }: SpaceProps) {
  const { space } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const found = spaceById(space);
  if (found === undefined) notFound();
  return <SpaceView space={found} locale={locale} />;
}
