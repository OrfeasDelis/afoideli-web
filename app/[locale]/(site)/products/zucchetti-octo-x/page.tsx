import { setRequestLocale } from "next-intl/server";
import { OctoXView } from "@/components/prototype/OctoXView";

export default async function OctoXPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OctoXView />;
}
