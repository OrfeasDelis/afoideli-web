import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { KitchenView } from "@/components/prototype/KitchenView";

// Only Kover Kitchen Outdoor has a kitchen page in the prototype.
export function generateStaticParams() {
  return [{ kitchen: "kover-kitchen-outdoor" }];
}

export const dynamicParams = false;

export default async function KitchenPage({ params }: { params: Promise<{ locale: string; kitchen: string }> }) {
  const { locale, kitchen } = await params;
  setRequestLocale(locale);
  if (kitchen !== "kover-kitchen-outdoor") notFound();
  return <KitchenView />;
}
