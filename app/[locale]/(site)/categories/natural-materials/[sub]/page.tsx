import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { subShown } from "@/components/pages/catalogue-records";
import { RecordsCategoryView } from "@/components/pages/CategoryViews";
import { subCategoryHref, subCategoryLabel } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { naturalMaterialSubTitle, pageMeta } from "@/components/pages/page-titles";
import { category } from "@/lib/content/taxonomy";

// The natural materials' sub-categories of the taxonomy («Φυσικό terrazzo», «Επιφάνειες»), each a page of its own, as
// the tile looks and the sanitary ware have.
export function generateStaticParams() {
  return (category("natural-materials", "el")?.subs ?? []).map((sub) => ({ sub: sub.id }));
}

type NaturalMaterialsSubProps = { params: Promise<{ locale: string; sub: string }> };

// A natural material that holds nothing has no page until its first record: by the owner's decision an empty
// sub-category is hidden.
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
