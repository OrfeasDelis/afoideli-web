import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { pageLocale } from "@/components/prototype/page-locale";
import { Shell } from "@/components/prototype/Shell";
import { descriptionMeta, siteTitle } from "@/components/prototype/page-titles";
import { getSite } from "@/lib/content";
import { getEnv } from "@/lib/env";
import { isIndexable } from "@/lib/indexing";
// The prototype's pages sit on the Floor + Bath system (round 13): its generated stylesheet, the bridge that maps the old
// tokens onto it, then the shell's own rules. Imported here and not in the locale layout, so the design-system preview
// pages keep the old system untouched. They come after the locale layout's stylesheets.
import "@/design-system/floor-bath/generated/floor-bath.css";
// Round 18: the values the layer below needs and the system does not name, so that styles/floor-bath/ holds no colour literal.
import "@/design-system/site/floor-bath-tokens.css";
import "@/styles/floor-bath/bridge.css";
import "@/styles/floor-bath/shell.css";
// Wave 8 (BR-02): the search's own line, «Δεν βρέθηκαν αποτελέσματα», in the picks' box.
import "@/styles/floor-bath/search.css";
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

// Every tab reads «<page name> · <company name>» and Home the company name alone; the company name is the site record's, in
// the page's language, and so is the title template once the record has one written (round 17). Search engines may index the pages only at the production stage with the site password off
// (lib/indexing.ts, round 17, R-29): index, follow then, and noindex, nofollow in the review stage or behind the password,
// as robots.ts and sitemap.ts say too. A page with no description of its own takes the site record's (R-30), never
// placeholder copy. Each page names its canonical address and its language versions (page-titles.ts, pageMeta): relative
// addresses, made absolute against SITE_URL once the site has one (required in the production stage, lib/env.ts).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  const site = await getSite(locale);
  const env = getEnv();
  const indexable = isIndexable(env);
  return {
    title: siteTitle(site.company.name, site.seo.titleTemplate),
    ...descriptionMeta(site.seo.description),
    robots: { index: indexable, follow: indexable },
    ...(env.SITE_URL === null ? {} : { metadataBase: new URL(env.SITE_URL) }),
  };
}

// Round 17: the site is Greek and English, Greek at the root and English under /en (i18n/routing.ts). Any other language
// segment is Not found, as the locale layout already answers.
export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  return <Shell locale={locale}>{children}</Shell>;
}
