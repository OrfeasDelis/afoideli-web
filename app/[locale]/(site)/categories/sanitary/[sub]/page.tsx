import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SanitaryView } from "@/components/prototype/CategoryViews";
import { SANITARY_SUBS, sanitarySubHref, type SanitarySub } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta, sanitarySubTitle } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return SANITARY_SUBS.map((sub) => ({ sub }));
}

export const dynamicParams = false;

function isSub(value: string): value is SanitarySub {
  return (SANITARY_SUBS as readonly string[]).includes(value);
}

type SanitarySubProps = { params: Promise<{ locale: string; sub: string }> };

export async function generateMetadata({ params }: SanitarySubProps): Promise<Metadata> {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  if (!isSub(sub)) return {};
  return pageMeta(sanitarySubTitle(sub, locale), sanitarySubHref(sub, "el"), locale);
}

export default async function SanitarySubPage({ params }: SanitarySubProps) {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (!isSub(sub)) notFound();
  return <SanitaryView sub={sub} locale={locale} />;
}
