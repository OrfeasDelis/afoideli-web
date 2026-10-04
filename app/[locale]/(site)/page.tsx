import { setRequestLocale } from "next-intl/server";
import { HomeView } from "@/components/prototype/HomeView";
import { getPage, listShowrooms } from "@/lib/content";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [page, showrooms] = await Promise.all([getPage("el", "home"), listShowrooms("el")]);
  return <HomeView statement={page?.title ?? ""} showrooms={showrooms.items} />;
}
