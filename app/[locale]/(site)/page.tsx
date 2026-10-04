import { setRequestLocale } from "next-intl/server";
import { HomeView } from "@/components/prototype/HomeView";
import { getPage } from "@/lib/content";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const page = await getPage("el", "home");
  return <HomeView statement={page?.title ?? ""} />;
}
