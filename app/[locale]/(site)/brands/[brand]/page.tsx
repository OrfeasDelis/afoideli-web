import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { BRAND_IDS, RECORD_BRAND_IDS } from "@/components/prototype/nav";
import { brandTitle, titleMeta } from "@/components/prototype/page-titles";
import { getBrand } from "@/lib/content";

export function generateStaticParams() {
  return [...BRAND_IDS, ...RECORD_BRAND_IDS].map((brand) => ({ brand }));
}

export const dynamicParams = false;

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  if ((RECORD_BRAND_IDS as readonly string[]).includes(brand)) return titleMeta((await getBrand("el", brand))?.name);
  return titleMeta(brandTitle(brand));
}

export default async function BrandPage({ params }: { params: Promise<{ locale: string; brand: string }> }) {
  const { locale, brand } = await params;
  setRequestLocale(locale);
  const id = BRAND_IDS.find((candidate) => candidate === brand);
  if (id !== undefined) return <BrandView id={id} />;
  const recordId = RECORD_BRAND_IDS.find((candidate) => candidate === brand);
  if (recordId === undefined) notFound();
  return <BrandRecordView id={recordId} />;
}
