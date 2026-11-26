import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { pageLocale } from "@/components/pages/page-locale";
import { Shell } from "@/components/pages/Shell";
import { descriptionMeta, siteTitle } from "@/components/pages/page-titles";
import { getSite } from "@/lib/content";
import { getEnv } from "@/lib/env";
import { isIndexable } from "@/lib/indexing";
// The site's pages load no stylesheet of their own: the locale layout's styles/index.css styles every page.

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
