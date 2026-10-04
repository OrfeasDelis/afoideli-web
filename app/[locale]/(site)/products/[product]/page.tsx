import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FlowView, HighlineView } from "@/components/prototype/ModelViews";

const PRODUCTS = ["dave-cabinet-highline", "flow"] as const;

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ product }));
}

export const dynamicParams = false;

export default async function ProductPage({ params }: { params: Promise<{ locale: string; product: string }> }) {
  const { locale, product } = await params;
  setRequestLocale(locale);
  if (product === "dave-cabinet-highline") return <HighlineView />;
  if (product === "flow") return <FlowView />;
  notFound();
}
