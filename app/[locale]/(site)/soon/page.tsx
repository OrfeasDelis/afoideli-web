import { setRequestLocale } from "next-intl/server";
import { NotYetView } from "@/components/prototype/NotYetView";

export default async function NotYetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NotYetView />;
}
