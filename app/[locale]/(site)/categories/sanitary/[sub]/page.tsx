import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/prototype/catalogue-records";
import { SanitaryView } from "@/components/prototype/CategoryViews";
import { sanitarySubHref, sanitarySubs, type SanitarySub } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta, sanitarySubTitle } from "@/components/prototype/page-titles";

// The sanitary ware's sub-categories of the taxonomy (round 17, R-11).
export function generateStaticParams() {
  return sanitarySubs().map((sub) => ({ sub }));
}

export const dynamicParams = false;

function isSub(value: string): value is SanitarySub {
  return sanitarySubs().includes(value);
}

/** Round 17 (D-07): a sanitary ware that holds nothing has no page until its first record. */
async function isServed(value: string): Promise<boolean> {
  return isSub(value) && (await subShown("el"))("sanitary", value);
}

type SanitarySubProps = { params: Promise<{ locale: string; sub: string }> };

export async function generateMetadata({ params }: SanitarySubProps): Promise<Metadata> {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  if (!(await isServed(sub))) return {};
  return pageMeta(sanitarySubTitle(sub, locale), sanitarySubHref(sub, "el"), locale);
}

export default async function SanitarySubPage({ params }: SanitarySubProps) {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (!isSub(sub) || !(await isServed(sub))) notFound();
  return <SanitaryView sub={sub} locale={locale} />;
}
