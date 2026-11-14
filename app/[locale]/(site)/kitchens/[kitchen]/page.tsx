import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { KitchenView } from "@/components/prototype/KitchenView";
import { compositionHref } from "@/components/prototype/nav";
import { listProducts } from "@/lib/content";
import { KITCHEN_TITLE, titleMeta } from "@/components/prototype/page-titles";

/** The Kover Kitchen Outdoor programme, built from the demo dataset: the one kitchen page. */
const KOVER = "kover-kitchen-outdoor";
/** The prototype is Greek only (the site layout answers Not found for any other language). */
const LANG = "el";

/** The compositions of the content records: every product of the kitchens category. They once had pages here. */
async function compositionSlugs(): Promise<readonly string[]> {
  return (await listProducts(LANG, { category: "kitchens" })).items.map((card) => card.slug);
}

export async function generateStaticParams() {
  return [KOVER, ...(await compositionSlugs())].map((kitchen) => ({ kitchen }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ kitchen: string }> }): Promise<Metadata> {
  const { kitchen } = await params;
  // A composition address redirects to the collection page, which names itself.
  return titleMeta(kitchen === KOVER ? KITCHEN_TITLE : undefined);
}

export default async function KitchenPage({ params }: { params: Promise<{ locale: string; kitchen: string }> }) {
  const { locale, kitchen } = await params;
  setRequestLocale(locale);
  if (kitchen === KOVER) return <KitchenView />;
  // A composition has no page of its own: its old address leads, permanently, to its place on the collection page.
  if (!(await compositionSlugs()).includes(kitchen)) notFound();
  permanentRedirect(compositionHref(kitchen));
}
