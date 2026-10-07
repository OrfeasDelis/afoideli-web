import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { BRAND_IDS, RECORD_BRAND_IDS } from "@/components/prototype/nav";

export function generateStaticParams() {
  return [...BRAND_IDS, ...RECORD_BRAND_IDS].map((brand) => ({ brand }));
}

export const dynamicParams = false;

export default async function BrandPage({ params }: { params: Promise<{ locale: string; brand: string }> }) {
  const { locale, brand } = await params;
  setRequestLocale(locale);
  const id = BRAND_IDS.find((candidate) => candidate === brand);
  if (id !== undefined) return <BrandView id={id} />;
  const recordId = RECORD_BRAND_IDS.find((candidate) => candidate === brand);
  if (recordId === undefined) notFound();
  return <BrandRecordView id={recordId} />;
}
