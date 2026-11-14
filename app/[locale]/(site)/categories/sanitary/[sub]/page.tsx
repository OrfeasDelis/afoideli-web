import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SanitaryView } from "@/components/prototype/CategoryViews";
import { SANITARY_SUBS, type SanitarySub } from "@/components/prototype/nav";
import { sanitarySubTitle, titleMeta } from "@/components/prototype/page-titles";

export function generateStaticParams() {
  return SANITARY_SUBS.map((sub) => ({ sub }));
}

export const dynamicParams = false;

function isSub(value: string): value is SanitarySub {
  return (SANITARY_SUBS as readonly string[]).includes(value);
}

export async function generateMetadata({ params }: { params: Promise<{ sub: string }> }): Promise<Metadata> {
  const { sub } = await params;
  return titleMeta(sanitarySubTitle(sub));
}

export default async function SanitarySubPage({ params }: { params: Promise<{ locale: string; sub: string }> }) {
  const { locale, sub } = await params;
  setRequestLocale(locale);
  if (!isSub(sub)) notFound();
  return <SanitaryView sub={sub} />;
}
