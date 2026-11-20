import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { PrivacyView } from "@/components/prototype/PrivacyView";
import { getPage } from "@/lib/content";
import { pagePath } from "@/lib/content/routes";

type PrivacyProps = { params: Promise<{ locale: string }> };

// The Privacy page (round 17, R-35) is the owner's notice from its content record: Not found until the record holds a
// section, so that nothing shows, or is linked, before the owner supplies the text.
async function notice(locale: string) {
  const page = await getPage(pageLocale(locale), "privacy");
  return page !== null && page.sections.length > 0 ? page : null;
}

export async function generateMetadata({ params }: PrivacyProps): Promise<Metadata> {
  const { locale } = await params;
  const page = await notice(locale);
  return page === null ? {} : pageMeta(page.title, pagePath("privacy", "el"), pageLocale(locale));
}

export default async function PrivacyPage({ params }: PrivacyProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const page = await notice(locale);
  if (page === null) notFound();
  return <PrivacyView page={page} />;
}
