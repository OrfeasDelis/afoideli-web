import { setRequestLocale } from "next-intl/server";
import { HomeView } from "@/components/prototype/HomeView";
import { listShowrooms } from "@/lib/content";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const showrooms = await listShowrooms("el");
  return <HomeView showrooms={showrooms.items} />;
}
