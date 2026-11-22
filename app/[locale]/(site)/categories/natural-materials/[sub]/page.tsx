import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/prototype/catalogue-records";
import { RecordsCategoryView } from "@/components/prototype/CategoryViews";
import { subCategoryHref, subCategoryLabel } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { naturalMaterialSubTitle, pageMeta } from "@/components/prototype/page-titles";
import { category } from "@/lib/content/taxonomy";

// The natural materials' sub-categories of the taxonomy (round 17, wave 6: terrazzo moved under Natural materials, so
// «Φυσικό terrazzo» has a page of its own, as the tile looks and the sanitary ware do).
export function generateStaticParams() {
  return (category("natural-materials", "el")?.subs ?? []).map((sub) => ({ sub: sub.id }));
}

export const dynamicParams = false;

type NaturalMaterialsSubProps = { params: Promise<{ locale: string; sub: string }> };

// Round 17 (D-07): a natural material that holds nothing has no page until its first record.
const isServed = async (sub: string): Promise<boolean> => subCategoryLabel("natural-materials", sub, "el") !== undefined && (await subShown("el"))("natural-materials", sub);

export async function generateMetadata({ params }: NaturalMaterialsSubProps): Promise<Metadata> {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  return (await isServed(sub)) ? pageMeta(naturalMaterialSubTitle(sub, locale), subCategoryHref("natural-materials", sub, "el"), locale) : {};
}

export default async function NaturalMaterialsSubPage({ params }: NaturalMaterialsSubProps) {
  const { sub } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (!(await isServed(sub))) notFound();
  return <RecordsCategoryView id="natural-materials" sub={sub} locale={locale} />;
}
