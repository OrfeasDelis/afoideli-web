import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { getBrand } from "@/lib/content";
import { pathFor } from "@/lib/content/routes";

// A page for every brand record the content layer serves at this stage, so a new brand record has its page with no code.
// Every brand page is its record's, in the review stage as at the production stage (round 17, wave 8: RD-06, CN-07, the
// owner's answer of 2026-11-22); the design system's demo dataset draws none. Any other slug, a record the stage hides
// among them, is Not found.
export async function generateStaticParams() {
  return (await brandPageSlugs()).map((brand) => ({ brand }));
}

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  // Every brand page stands at /brands/<slug>, in each language (lib/content/routes.ts).
  const record = await getBrand(locale, brand);
  return record === null ? {} : pageMeta(record.name, pathFor("brand", brand, "el"), locale, record.seo.description);
}

export default async function BrandPage({ params }: BrandProps) {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if ((await getBrand(locale, brand)) === null) notFound();
  return <BrandRecordView id={brand} locale={locale} />;
}
