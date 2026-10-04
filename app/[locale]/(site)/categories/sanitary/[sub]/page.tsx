import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SanitaryView } from "@/components/prototype/CategoryViews";
import { SANITARY_SUBS, type SanitarySub } from "@/components/prototype/nav";

export function generateStaticParams() {
  return SANITARY_SUBS.map((sub) => ({ sub }));
}

export const dynamicParams = false;

function isSub(value: string): value is SanitarySub {
  return (SANITARY_SUBS as readonly string[]).includes(value);
}

export default async function SanitarySubPage({ params }: { params: Promise<{ locale: string; sub: string }> }) {
  const { locale, sub } = await params;
  setRequestLocale(locale);
  if (!isSub(sub)) notFound();
  return <SanitaryView sub={sub} />;
}
