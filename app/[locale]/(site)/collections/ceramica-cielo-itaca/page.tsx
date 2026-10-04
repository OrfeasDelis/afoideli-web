import { setRequestLocale } from "next-intl/server";
import { ItacaView } from "@/components/prototype/ItacaView";

export default async function ItacaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ItacaView />;
}
