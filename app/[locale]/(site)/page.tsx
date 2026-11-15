import { setRequestLocale } from "next-intl/server";
import { HomePage as HomeTemplate } from "@/components/floor-bath/home/HomePage";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomeTemplate />;
}
