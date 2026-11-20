import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { BRAND_IDS, brandHref, RECORD_BRAND_IDS } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { brandTitle, pageMeta } from "@/components/prototype/page-titles";
import { getBrand } from "@/lib/content";

export function generateStaticParams() {
  return [...BRAND_IDS, ...RECORD_BRAND_IDS].map((brand) => ({ brand }));
}

export const dynamicParams = false;

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  if ((RECORD_BRAND_IDS as readonly string[]).includes(brand)) {
    const record = await getBrand(locale, brand);
    return record === null ? {} : pageMeta(record.name, brandHref(brand, "el"), locale);
  }
  const name = brandTitle(brand);
  return name === undefined ? {} : pageMeta(name, brandHref(brand, "el"), locale);
}

export default async function BrandPage({ params }: BrandProps) {
  const { brand } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const id = BRAND_IDS.find((candidate) => candidate === brand);
  if (id !== undefined) return <BrandView id={id} locale={locale} />;
  const recordId = RECORD_BRAND_IDS.find((candidate) => candidate === brand);
  if (recordId === undefined) notFound();
  return <BrandRecordView id={recordId} locale={locale} />;
}
