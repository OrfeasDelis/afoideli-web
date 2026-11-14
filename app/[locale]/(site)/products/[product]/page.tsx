import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HighlineView } from "@/components/prototype/ModelViews";
import { DecorView } from "@/components/prototype/DecorView";
import { categoryHref, compositionHref, decorPage, DECOR_PAGES } from "@/components/prototype/nav";
import { ThinModelView } from "@/components/prototype/ThinModelView";
import { recordBack } from "@/components/prototype/record-back";
import { ProductPage as RecordPage } from "@/components/site/ProductPage";
import { getProduct, listProducts, listSlugs } from "@/lib/content";
import { decorTitle, modelTitle, titleMeta } from "@/components/prototype/page-titles";

/** The prototype's own models, built from the demo dataset; every other product is a record of content/. */
const PRODUCTS = ["dave-cabinet-highline", "dave-cabinet-backwall", "flow"] as const;
/** The prototype is Greek only (the site layout answers Not found for any other language). */
const LANG = "el";

export async function generateStaticParams() {
  const records = await listSlugs("product");
  // A record that shares a slug with a prototype model is shadowed by it, never built twice.
  return [...new Set([...PRODUCTS, ...DECOR_PAGES.map((page) => page.slug), ...records])].map((product) => ({ product }));
}

export const dynamicParams = false;

/** The prototype model pages' names, by their address, in the demo dataset. */
const MODEL_IDS: Readonly<Record<string, string>> = { "dave-cabinet-highline": "highline", flow: "flow", "dave-cabinet-backwall": "backwall" };

export async function generateMetadata({ params }: { params: Promise<{ product: string }> }): Promise<Metadata> {
  const { product } = await params;
  const modelId = MODEL_IDS[product];
  if (modelId !== undefined) return titleMeta(modelTitle(modelId));
  const decor = decorPage(product);
  if (decor !== undefined) return titleMeta(decorTitle(decor.id));
  return titleMeta((await getProduct(LANG, product))?.name);
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; product: string }> }) {
  const { locale, product } = await params;
  setRequestLocale(locale);
  const decor = decorPage(product);
  if (decor !== undefined) return <DecorView id={decor.id} />;
  if (product === "dave-cabinet-highline") return <HighlineView />;
  if (product === "flow") return <ThinModelView id="flow" backHref={categoryHref("sanitary")} backLabel="Είδη υγιεινής" />;
  if (product === "dave-cabinet-backwall") return <ThinModelView id="backwall" backHref={categoryHref("furniture")} backLabel="Έπιπλα μπάνιου" />;
  // A kitchen composition has no page of its own: its product address leads to its place on the collection page.
  if ((await listProducts(LANG, { category: "kitchens" })).items.some((card) => card.slug === product)) permanentRedirect(compositionHref(product));
  const record = await getProduct(LANG, product);
  if (record === null) notFound();
  // The brand and collection pages are not built yet, so the back link goes to the prototype's category page.
  return <RecordPage product={record} locale={LANG} back={recordBack(record.brand.slug)} />;
}
