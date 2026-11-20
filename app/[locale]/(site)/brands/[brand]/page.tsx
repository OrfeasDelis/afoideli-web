import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { BRAND_IDS } from "@/components/prototype/nav";
import { brandTitle, titleMeta } from "@/components/prototype/page-titles";
import { getBrand } from "@/lib/content";

// The demo dataset's brand pages (Kronos, Florim) and, since round 17, a page for every brand record the content layer
// serves, so a new brand record has its page with no code. Any other slug is Not found.
export async function generateStaticParams() {
  return (await brandPageSlugs()).map((brand) => ({ brand }));
}

export const dynamicParams = false;

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

const demoBrand = (brand: string) => BRAND_IDS.find((candidate) => candidate === brand);

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  if (demoBrand(brand) !== undefined) return titleMeta(brandTitle(brand));
  return titleMeta((await getBrand("el", brand))?.name);
}

export default async function BrandPage({ params }: { params: Promise<{ locale: string; brand: string }> }) {
  const { locale, brand } = await params;
  setRequestLocale(locale);
  const id = demoBrand(brand);
  if (id !== undefined) return <BrandView id={id} />;
  if ((await getBrand("el", brand)) === null) notFound();
  return <BrandRecordView id={brand} />;
}
