import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { BrandView } from "@/components/prototype/BrandViews";
import { BRAND_IDS } from "@/components/prototype/nav";
import { brandTitle, titleMeta } from "@/components/prototype/page-titles";
import { getBrand, listSlugs } from "@/lib/content";

// Every brand has its page (round 18): the demo dataset's two (Kronos, Florim), then every brand record the content layer
// serves, each through the one record view, so adding a record adds a page with no code. Any other slug is Not found.
// The prototype is Greek only (the site layout answers Not found for any other language), so records are read in Greek.
export async function generateStaticParams() {
  return [...new Set([...BRAND_IDS, ...(await listSlugs("brand"))])].map((brand) => ({ brand }));
}

type BrandProps = { params: Promise<{ locale: string; brand: string }> };

const demoBrand = (slug: string) => BRAND_IDS.find((candidate) => candidate === slug);

export async function generateMetadata({ params }: BrandProps): Promise<Metadata> {
  const { brand } = await params;
  return titleMeta(demoBrand(brand) === undefined ? (await getBrand("el", brand))?.name : brandTitle(brand));
}

export default async function BrandPage({ params }: BrandProps) {
  const { locale, brand } = await params;
  setRequestLocale(locale);
  const id = demoBrand(brand);
  if (id !== undefined) return <BrandView id={id} />;
  const record = await getBrand("el", brand);
  if (record === null) notFound();
  return <BrandRecordView id={record.slug} />;
}
