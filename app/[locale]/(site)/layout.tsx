import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Shell } from "@/components/prototype/Shell";
import { siteTitle } from "@/components/prototype/page-titles";
import { getSite } from "@/lib/content";

// Every tab reads «<page name> · <company name>» and Home the company name alone; the company name is the site record's.
// The review stage (SITE_PLAN.md 1.3) keeps every page out of search engines: noindex, nofollow here, and robots.ts.
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite("el");
  return { title: siteTitle(site.company.name), robots: { index: false, follow: false } };
}

// The prototype is Greek only: the English addresses answer Not found rather than showing Greek copy under /en.
export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "el") notFound();
  setRequestLocale(locale);
  return <Shell>{children}</Shell>;
}
