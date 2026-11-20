import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { categoryHref, compositionHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { listProducts } from "@/lib/content";

/**
 * Kover Kitchen Outdoor, once the one kitchen page, built from the design system's demo dataset: retired by the owner
 * (round 17, A-22, with the sample data it was made of). Its old address leads, permanently, to the kitchens category.
 */
const RETIRED = "kover-kitchen-outdoor";

/** The compositions of the content records: every product of the kitchens category. They once had pages here. */
async function compositionSlugs(): Promise<readonly string[]> {
  return (await listProducts("el", { category: "kitchens" })).items.map((card) => card.slug);
}

export async function generateStaticParams() {
  return [RETIRED, ...(await compositionSlugs())].map((kitchen) => ({ kitchen }));
}

export const dynamicParams = false;

type KitchenProps = { params: Promise<{ locale: string; kitchen: string }> };

// Every address here redirects (to the kitchens category or to a composition's place on its collection page), and the
// page it leads to names itself, so this route names nothing.
export default async function KitchenPage({ params }: KitchenProps) {
  const { kitchen } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (kitchen === RETIRED) permanentRedirect(categoryHref("kitchens", locale));
  // A composition has no page of its own: its old address leads, permanently, to its place on the collection page.
  if (!(await compositionSlugs()).includes(kitchen)) notFound();
  permanentRedirect(compositionHref(kitchen, locale));
}
