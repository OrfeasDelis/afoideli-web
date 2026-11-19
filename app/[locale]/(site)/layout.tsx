import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Shell } from "@/components/prototype/Shell";
import { siteTitle } from "@/components/prototype/page-titles";
import { getSite } from "@/lib/content";
// The prototype's pages sit on the Floor + Bath system (round 13): its generated stylesheet, the bridge that maps the old
// tokens onto it, then the shell's own rules. Imported here and not in the locale layout, so the design-system preview
// pages keep the old system untouched. They come after the locale layout's stylesheets.
import "@/design-system/floor-bath/generated/floor-bath.css";
// Round 18: the values the layer below needs and the system does not name, so that styles/floor-bath/ holds no colour literal.
import "@/design-system/site/floor-bath-tokens.css";
import "@/styles/floor-bath/bridge.css";
import "@/styles/floor-bath/shell.css";
import "@/styles/floor-bath/home.css";
// Round 13, task 3: the shared pieces of every other page, restyled as the new system draws its own (scoped under .site-frame).
import "@/styles/floor-bath/restyle.css";
import "@/styles/floor-bath/restyle-catalogue.css";
import "@/styles/floor-bath/restyle-forms.css";
// Round 13, task 4: the index and information pages' hero, brand directory, showrooms and contact.
import "@/styles/floor-bath/pages.css";
// Round 13, task 5: the collection, product and kitchen pages' head, section blocks and configuration layout.
import "@/styles/floor-bath/detail.css";
// Round 13, task B: the one compact collection template for every product family.
import "@/styles/floor-bath/collection.css";
// Round 15: the tile layout, a tiles record's collection page after the reference page the user chose, its opener and its range band.
import "@/styles/floor-bath/collection-tile.css";
import "@/styles/floor-bath/collection-tile-opener.css";
import "@/styles/floor-bath/collection-tile-range.css";
// Round 15: the fittings layout, a taps record's collection page after the reference page the user chose, and its products.
import "@/styles/floor-bath/collection-fittings.css";
import "@/styles/floor-bath/collection-fittings-products.css";
// Round 13, task C: the product sheet, every product's page since round 14, task E.
import "@/styles/floor-bath/product.css";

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
