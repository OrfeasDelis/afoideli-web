import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HighlineView } from "@/components/prototype/ModelViews";
import { categoryHref } from "@/components/prototype/nav";
import { ThinModelView } from "@/components/prototype/ThinModelView";

const PRODUCTS = ["dave-cabinet-highline", "dave-cabinet-backwall", "flow"] as const;

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ product }));
}

export const dynamicParams = false;

export default async function ProductPage({ params }: { params: Promise<{ locale: string; product: string }> }) {
  const { locale, product } = await params;
  setRequestLocale(locale);
  if (product === "dave-cabinet-highline") return <HighlineView />;
  if (product === "flow") return <ThinModelView id="flow" backHref={categoryHref("sanitary")} backLabel="Είδη υγιεινής" />;
  if (product === "dave-cabinet-backwall") return <ThinModelView id="backwall" backHref={categoryHref("furniture")} backLabel="Έπιπλα μπάνιου" />;
  notFound();
}
