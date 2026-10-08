import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CompositionView } from "@/components/prototype/CompositionView";
import { KitchenView } from "@/components/prototype/KitchenView";
import { listProducts } from "@/lib/content";

/** The Kover Kitchen Outdoor programme, built from the demo dataset: the one kitchen page that is not a content record. */
const KOVER = "kover-kitchen-outdoor";
/** The prototype is Greek only (the site layout answers Not found for any other language). */
const LANG = "el";

/** The compositions of the content records: every product of the kitchens category. */
async function compositionSlugs(): Promise<readonly string[]> {
  return (await listProducts(LANG, { category: "kitchens" })).items.map((card) => card.slug);
}

export async function generateStaticParams() {
  return [KOVER, ...(await compositionSlugs())].map((kitchen) => ({ kitchen }));
}

export const dynamicParams = false;

export default async function KitchenPage({ params }: { params: Promise<{ locale: string; kitchen: string }> }) {
  const { locale, kitchen } = await params;
  setRequestLocale(locale);
  if (kitchen === KOVER) return <KitchenView />;
  if (!(await compositionSlugs()).includes(kitchen)) notFound();
  return <CompositionView slug={kitchen} />;
}
