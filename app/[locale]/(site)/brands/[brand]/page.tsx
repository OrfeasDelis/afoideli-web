import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { demoBrandIds, demoBrandName } from "@/components/prototype/demo-catalogue";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { getBrand } from "@/lib/content";
import { pathFor } from "@/lib/content/routes";

// A page for every brand record the content layer serves at this stage, so a new brand record has its page with no code,
// and in the review stage the demo dataset's brand pages (Kronos, Florim; demo-catalogue.ts). Any other slug, a record the
// stage hides among them, is Not found.
export async function generateStaticParams() {
  return (await brandPageSlugs()).map((brand) => ({ brand }));
}

export const dynamicParams = false;

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

const demoBrand = (brand: string): string | undefined => demoBrandIds().find((candidate) => candidate === brand);

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  // Every brand page stands at /brands/<slug>, in each language (lib/content/routes.ts).
  const path = pathFor("brand", brand, "el");
  const demoName = demoBrandName(brand);
  if (demoName !== undefined) return pageMeta(demoName, path, locale);
  const record = await getBrand(locale, brand);
  return record === null ? {} : pageMeta(record.name, path, locale, record.seo.description);
}

export default async function BrandPage({ params }: BrandProps) {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const id = demoBrand(brand);
  if (id !== undefined) return <BrandView id={id} locale={locale} />;
  if ((await getBrand(locale, brand)) === null) notFound();
  return <BrandRecordView id={brand} locale={locale} />;
}
