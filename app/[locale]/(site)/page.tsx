import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { HomePage as HomeTemplate } from "@/components/templates/home/HomePage";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { alternatesMeta } from "@/components/pages/page-titles";

type HomeProps = { params: Promise<{ locale: string }> };

// Home has no title of its own (the layout's default, the company's name), only its language versions.
export async function generateMetadata({ params }: HomeProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return { alternates: alternatesMeta(pageHref("home", "el"), locale) };
}

export default async function HomePage({ params }: HomeProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <HomeTemplate locale={locale} />;
}
