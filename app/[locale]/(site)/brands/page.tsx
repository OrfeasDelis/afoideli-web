import { setRequestLocale } from "next-intl/server";
import { BrandsIndexView } from "@/components/prototype/BrandViews";

export default async function BrandsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BrandsIndexView />;
}
