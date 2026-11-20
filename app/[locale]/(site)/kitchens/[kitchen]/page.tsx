import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { KitchenView } from "@/components/prototype/KitchenView";
import { compositionHref, pageHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { KITCHEN_TITLE, pageMeta } from "@/components/prototype/page-titles";
import { listProducts } from "@/lib/content";

/** The Kover Kitchen Outdoor programme, built from the demo dataset: the one kitchen page. */
const KOVER = "kover-kitchen-outdoor";

/** The compositions of the content records: every product of the kitchens category. They once had pages here. */
async function compositionSlugs(): Promise<readonly string[]> {
  return (await listProducts("el", { category: "kitchens" })).items.map((card) => card.slug);
}

export async function generateStaticParams() {
  return [KOVER, ...(await compositionSlugs())].map((kitchen) => ({ kitchen }));
}

export const dynamicParams = false;

type KitchenProps = { params: Promise<{ locale: string; kitchen: string }> };

export async function generateMetadata({ params }: KitchenProps): Promise<Metadata> {
  const { kitchen } = await params;
  const locale = pageLocale((await params).locale);
  // A composition address redirects to the collection page, which names itself.
  return kitchen === KOVER ? pageMeta(KITCHEN_TITLE, pageHref("kitchen", "el"), locale) : {};
}

export default async function KitchenPage({ params }: KitchenProps) {
  const { kitchen } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  if (kitchen === KOVER) return <KitchenView locale={locale} />;
  // A composition has no page of its own: its old address leads, permanently, to its place on the collection page.
  if (!(await compositionSlugs()).includes(kitchen)) notFound();
  permanentRedirect(compositionHref(kitchen, locale));
}
